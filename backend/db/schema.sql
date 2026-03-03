-- Project Collaboration and Milestone Tracker Database Schema
-- Import this file using: mysql -u <user> -p <database> < schema.sql

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS attachment, comment, project_chat, milestone, task, project_team, team, project, user;

-- User Table
CREATE TABLE user (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(50) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    UserRole ENUM('Admin', 'Member', 'Viewer') DEFAULT 'Member',
    Mobile VARCHAR(15),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Project Table
CREATE TABLE project (
    ProjectID INT AUTO_INCREMENT PRIMARY KEY,
    ProjectName VARCHAR(100) NOT NULL,
    Description TEXT,
    StartDate DATE,
    DueDate DATE,
    Status ENUM('Planned', 'Active', 'Completed', 'Archived') DEFAULT 'Planned',
    ProjectLeadID INT,
    FOREIGN KEY (ProjectLeadID) REFERENCES user(UserID) ON DELETE SET NULL ON UPDATE CASCADE
);

-- Team Table
CREATE TABLE team (
    TeamID INT AUTO_INCREMENT PRIMARY KEY,
    TeamName VARCHAR(100) NOT NULL,
    Description TEXT
);

-- Project Team Table (Many-to-Many: Project <-> Team)
CREATE TABLE project_team (
    ProjectTeamID INT AUTO_INCREMENT PRIMARY KEY,
    ProjectID INT NOT NULL,
    TeamID INT NOT NULL,
    FOREIGN KEY (ProjectID) REFERENCES project(ProjectID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (TeamID) REFERENCES team(TeamID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Task Table
CREATE TABLE task (
    TaskID INT AUTO_INCREMENT PRIMARY KEY,
    TaskName VARCHAR(100) NOT NULL,
    Description TEXT,
    DueDate DATE NOT NULL,
    Priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
    Status ENUM('To Do', 'In Progress', 'Completed', 'Blocked') DEFAULT 'To Do',
    ProjectID INT NOT NULL,
    AssignedToID INT NOT NULL,
    FOREIGN KEY (ProjectID) REFERENCES project(ProjectID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (AssignedToID) REFERENCES user(UserID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Milestone Table
CREATE TABLE milestone (
    MilestoneID INT AUTO_INCREMENT PRIMARY KEY,
    MilestoneName VARCHAR(100) NOT NULL,
    TargetDate DATE NOT NULL,
    CompletionDate DATE,
    Description TEXT,
    ProjectID INT NOT NULL,
    FOREIGN KEY (ProjectID) REFERENCES project(ProjectID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Attachment Table
CREATE TABLE attachment (
    AttachmentID INT AUTO_INCREMENT PRIMARY KEY,
    FileName VARCHAR(255) NOT NULL,
    FilePath VARCHAR(255) NOT NULL,
    UploadedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UploadedBy INT NOT NULL,
    TaskID INT,
    ProjectID INT,
    FOREIGN KEY (UploadedBy) REFERENCES user(UserID) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (TaskID) REFERENCES task(TaskID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (ProjectID) REFERENCES project(ProjectID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Comment Table
CREATE TABLE comment (
    CommentID INT AUTO_INCREMENT PRIMARY KEY,
    CommentText TEXT NOT NULL,
    Timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UserID INT NOT NULL,
    TaskID INT NOT NULL,
    FOREIGN KEY (UserID) REFERENCES user(UserID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (TaskID) REFERENCES task(TaskID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Project Chat Table
CREATE TABLE project_chat (
    MessageID INT AUTO_INCREMENT PRIMARY KEY,
    ProjectID INT NOT NULL,
    UserID INT NOT NULL,
    message TEXT NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP NULL,
    FOREIGN KEY (ProjectID) REFERENCES project(ProjectID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (UserID) REFERENCES user(UserID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- End of schema.sql
