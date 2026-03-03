const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendEmail } = require('../services/emailService');

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
}

function passwordStrong(pw) {
  if (typeof pw !== 'string') return false;
  if (pw.length < 6) return false;
  if (!/[0-9]/.test(pw)) return false;
  return true;
}

// POST /api/auth/send-otp
exports.sendOtp = async (req, res) => {
  const { username, email } = req.body || {};

  // Generic response to avoid user enumeration
  const genericOk = () => res.status(200).json({ message: 'If the details are valid, an OTP has been sent.' });

  try {
    if (!username || !email) return genericOk();
    
    // Validate the user exists and email matches
    const [users] = await db.query('SELECT UserID, Username, Email FROM user WHERE Username = ? AND Email = ? LIMIT 1', [username, email]);
    if (users.length === 0) return genericOk();
    const user = users[0];

    // Cleanup old entries for this user
    await db.query('DELETE FROM otp WHERE Username = ?', [username]);

    const otp = generateOtp();
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otp, salt);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await db.query(
      'INSERT INTO otp (Username, OTPHash, ExpiryTimestamp) VALUES (?, ?, ?)',
      [username, otpHash, expiresAt]
    );

    // Send Email with OTP
    await sendEmail({
      to: email,
      subject: 'Password Reset OTP',
      text: `Your verification code is ${otp}. It expires in 5 minutes. If you did not request this code, please ignore this email.`
    });

    return genericOk();
  } catch (e) {
    console.error('sendOtp error:', e);
    return genericOk();
  }
};

// POST /api/auth/verify-otp
exports.verifyOtp = async (req, res) => {
  const { username, email, otp } = req.body || {};

  // Always generic error
  const genericErr = () => res.status(400).json({ message: 'Invalid OTP or expired. Please try again.' });

  try {
    if (!username || !email || !otp) return genericErr();

    const [rows] = await db.query(
      'SELECT OTPHash, ExpiryTimestamp FROM otp WHERE Username = ? ORDER BY ExpiryTimestamp DESC LIMIT 1',
      [username]
    );
    if (rows.length === 0) return genericErr();
    const record = rows[0];

    if (new Date(record.ExpiryTimestamp).getTime() < Date.now()) {
      await db.query('DELETE FROM otp WHERE Username = ? AND MobileNumber = ?', [username, mobile]);
      return genericErr();
    }
    const match = await bcrypt.compare(otp, record.OTPHash);
    if (!match) {
      return genericErr();
    }

    // Issue a short-lived reset token
    const resetToken = jwt.sign(
      { username, email, purpose: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );
    return res.status(200).json({ message: 'OTP verified.', resetToken });
  } catch (e) {
    console.error('verifyOtp error:', e);
    return genericErr();
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  const { username, email, newPassword, confirmPassword, resetToken } = req.body || {};

  const fail = (msg = 'Unable to reset password. Please try again.') =>
    res.status(400).json({ message: msg });

  try {
    if (!username || !email || !newPassword || !confirmPassword || !resetToken) {
      return fail();
    }
    if (newPassword !== confirmPassword) {
      return fail('Passwords do not match.');
    }
    if (!passwordStrong(newPassword)) {
      return fail('Password must be at least 6 characters and include a number.');
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return fail();
    }
    if (!payload || payload.purpose !== 'password_reset' || payload.username !== username || payload.email !== email) {
      return fail();
    }

    // Validate user
    const [users] = await db.query('SELECT UserID, Email FROM user WHERE Username = ? LIMIT 1', [username]);
    if (users.length === 0) return fail();
    if (users[0].Email !== email) return fail();

    // Update password
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);
    await db.query('UPDATE user SET PasswordHash = ? WHERE Username = ?', [hash, username]);

    // Cleanup OTP records for this username
    await db.query('DELETE FROM otp WHERE Username = ?', [username]);

    return res.status(200).json({ message: 'Password has been reset successfully.' });
  } catch (e) {
    console.error('resetPassword error:', e);
    return fail();
  }
};


