# QR Code Based Attendance System Module
## ERP Based Integrated Student Management System

### 1. Concept Overview
The QR Code Based Attendance System is a digital solution designed to streamline the attendance marking process in educational institutions. Unlike traditional manual roll-call methods, which are time-consuming and prone to errors or proxy attendance, this system leverages Quick Response (QR) code technology.

In this system, the faculty generates a unique, time-limited QR code for a specific class session using the web portal. Students then scan this QR code using their mobile application within the stipulated time (e.g., 30 seconds). Upon successful scanning, the system validates the student's identity and location (optional) and automatically marks them as 'Present' in the central database. This ensures real-time, accurate, and secure attendance tracking.

### 2. System Roles
The system is designed with specific privileges for three main user roles:

*   **Admin:** The administrator has complete control over the system. Their responsibilities include adding and managing users (faculty and students), configuring academic subjects/courses, and overseeing system settings.
*   **Faculty:** Faculty members are responsible for conducting classes. Their role involves logging into the system, selecting the subject and session, generating the attendance QR code, and viewing attendance reports.
*   **Student:** Students are the end-users who mark their attendance. Their role is limited to logging into their secure account, scanning the QR code displayed by the faculty, and viewing their own attendance history and percentage.

### 3. Workflow
The operational flow of the system is as follows:

1.  **Faculty Login & Selection:** The faculty logs into the ERP portal, selects the specific Class, Section, and Subject they are teaching.
2.  **Code Generation:** The faculty clicks "Generate Attendance". The server creates a unique, encrypted token containing session details and generating a timestamp. A QR code representing this token is displayed on the classroom projector/screen.
3.  **Student Scanning:** Students open the ERP mobile app, authenticate themselves, and use the camera to scan the displayed QR code.
4.  **Validation:** The backend server receives the scanned token along with the student's ID. It checks:
    *   Is the QR code expired? (Time limit check).
    *   Is the student assigned to this class?
    *   Has the student already submitted attendance for this session? (Duplicate check).
5.  **Recording:** If all checks pass, the attendance record is saved in the database with the status 'Present'.
6.  **Confirmation:** The student receives a success message ("Attendance Marked"), and the faculty’s screen updates the count of present students in real-time.

### 4. Security Measures
To ensure the integrity of the attendance data, several security measures are implemented:

*   **Time-Limited QR Codes:** The generated QR code is valid only for a short duration (e.g., 30-60 seconds). It regenerates or expires afterwards, preventing students from taking a photo and sharing it with absent friends later.
*   **One Device - One Account:** The logic enforces that a student account can only be active on one device at a time, preventing one student from logging in as multiple users on a single phone.
*   **JWT Authentication:** JSON Web Tokens (JWT) are used to securely transmit information between the client and server, ensuring that requests cannot be tampered with.
*   **Geo-Location Fencing (Optional):** The system can require the student's device GPS coordinates to be within the college campus radius to accept the scan, effectively stopping students from scanning a shared photo from their hostel or home.
*   **Duplicate Entry Prevention:** The database enforces a unique constraint on the combination of Student ID, Subject ID, and Date/Session, making it impossible to mark attendance twice.

### 5. Database Design (SQL Schema)
The system relies on a relational database structure. Below are the core schemas:

```sql
-- 1. Student Table
CREATE TABLE Student (
    student_id BIGINT PRIMARY KEY,
    roll_number VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(50),
    current_year INT
);

-- 2. Faculty Table
CREATE TABLE Faculty (
    faculty_id BIGINT PRIMARY KEY,
    employee_id VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(50)
);

-- 3. Subject Table
CREATE TABLE Subject (
    subject_id BIGINT PRIMARY KEY,
    subject_code VARCHAR(20) UNIQUE NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    faculty_id BIGINT,
    FOREIGN KEY (faculty_id) REFERENCES Faculty(faculty_id)
);

-- 4. QR Session Table (Stores active QR codes logs)
CREATE TABLE QR_Session (
    session_id BIGINT PRIMARY KEY,
    subject_id BIGINT NOT NULL,
    token_value VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_id) REFERENCES Subject(subject_id)
);

-- 5. Attendance Table
CREATE TABLE Attendance (
    attendance_id BIGINT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    status VARCHAR(10) DEFAULT 'PRESENT',
    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES Student(student_id),
    FOREIGN KEY (session_id) REFERENCES QR_Session(session_id),
    UNIQUE(student_id, session_id) -- Prevents duplicate attendance
);
```

### 6. Frontend Implementation (Logic Flow)
The frontend is built to handle the camera interaction and API communication efficiently.

**For Faculty (Web Portal):**
1.  **Session Setup:** Faculty selects "Start Attendance".
2.  **QR Display:** The frontend receives a token from the server and renders it as a QR code using a library like `qrcode.react`.
3.  **Live Updates:** The page polls the server or uses WebSockets to show a live counter of students who have successfully scanned.

**For Student (Mobile/Web View):**
1.  **Camera Access:** Utilizes the device's camera via `navigator.mediaDevices.getUserMedia` or a wrapper library like `react-qr-reader`.
2.  **Scan Event:** When a QR code is detected in the video stream, the app captures the string data (Token).
3.  **API Submission:** An immediate POST request is made to the backend with the Token and User Credentials.
4.  **Feedback:** 
    *   **Success:** A green success animation appears.
    *   **Failure:** A red error message (e.g., "Code Expired", "Already Marked") is displayed to guide the student.

### 7. Advantages & Conclusion

**Advantages:**
*   **High Accuracy:** Eliminates human errors involved in calling out names and manually ticking checkboxes.
*   **Reduced Proxy Attendance:** The short lifespans of the QR code and session constraints make it difficult for students to mark attendance for absent peers.
*   **Time Efficiency:** An entire class of 60+ students can mark their attendance simultaneously within seconds, saving 5-10 minutes of lecture time.
*   **Paperless & Eco-friendly:** Replaces physical attendance registers.
*   **Real-time Reporting:** Attendance data is instantly updated, allowing parents and administrators to view live status.

**Conclusion:**
The QR Code Based Attendance System represents a significant modernization of academic administration. By integrating this module into the ERP Student Management System, the institution benefits from automated data collection, enhanced security against fraud, and improved operational efficiency. The implementation ensures a seamless experience for both faculty and students, promoting a transparent and disciplined academic environment.
