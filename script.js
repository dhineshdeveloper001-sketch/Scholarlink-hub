const validUsers = [
            { id: 'F015', password: 'GCES0015', role: 'Faculty' },
            { id: 'P202', password: 'parent123', role: 'Parent' }
        ];

        let currentUser = null;
        let attendanceList = JSON.parse(localStorage.getItem('attendance')) || [];
        let gradeList = JSON.parse(localStorage.getItem('grades')) || [];
        let examList = JSON.parse(localStorage.getItem('exams')) || [];
        let eventList = JSON.parse(localStorage.getItem('events')) || [];
        let feedbackList = JSON.parse(localStorage.getItem('feedback')) || [];

        function login() {
            const userId = document.getElementById('userId').value.trim();
            const password = document.getElementById('password').value;
            const role = document.getElementById('userType').value;

            const user = validUsers.find(u => 
                u.id === userId && 
                u.password === password && 
                u.role === role
            );

            if (!user) {
                showNotification('Invalid credentials!', 'error');
                return;
            }

            currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));

            document.getElementById('loginContainer').classList.add('hidden');
            document.getElementById('app').classList.remove('hidden');
            
            customizeForRole();
            const defaultSection = currentUser.role === 'Parent' ? 'grades' : 'attendance';
            switchSection(defaultSection);
            const activeLink = document.querySelector(`.nav-link[data-section="${defaultSection}"]`);
            if (activeLink) setActive(activeLink);
            renderDataTables();
        }

        function logout() {
            currentUser = null;
            localStorage.removeItem('currentUser');
            document.getElementById('loginContainer').classList.remove('hidden');
            document.getElementById('app').classList.add('hidden');
            document.getElementById('userId').value = '';
            document.getElementById('password').value = '';
        }

        function setupNavigation() {
            document.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    switchSection(link.dataset.section);
                    setActive(link);
                });
            });
        }

        function switchSection(sectionId) {
            document.querySelectorAll('.section').forEach(sec => sec.classList.add('hidden'));
            document.getElementById(sectionId).classList.remove('hidden');
        }

        function setActive(activeLink) {
            document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
            activeLink.classList.add('active');
        }

        function customizeForRole() {
            const isParent = currentUser.role === 'Parent';
            
            document.getElementById('feedbackLink').classList.remove('hidden');
            document.getElementById('feedbackForm').classList.toggle('hidden', !isParent);

            ['attendanceForm', 'gradesForm', 'examForm', 'eventForm'].forEach(id => {
                document.getElementById(id).classList.toggle('hidden', isParent);
            });
        }

        function setupFormHandlers() {
            document.getElementById('attendanceForm').addEventListener('submit', (e) => {
                e.preventDefault();
                const studentId = document.getElementById('attStudentId').value;
                if (!/^S\d+$/.test(studentId)) {
                    showNotification('Student ID must be in S000 format!', 'error');
                    return;
                }

                attendanceList.push({
                    student: studentId,
                    date: document.getElementById('attDate').value,
                    status: document.getElementById('attStatus').value
                });
                localStorage.setItem('attendance', JSON.stringify(attendanceList));
                showNotification('Attendance recorded!');
                e.target.reset();
                renderDataTables();
            });

            document.getElementById('gradesForm').addEventListener('submit', (e) => {
                e.preventDefault();
                const studentId = document.getElementById('gradeStudentId').value;
                if (!/^S\d+$/.test(studentId)) {
                    showNotification('Student ID must be in S000 format!', 'error');
                    return;
                }

                gradeList.push({
                    student: studentId,
                    subject: document.getElementById('gradeSubject').value,
                    grade: document.getElementById('gradeValue').value
                });
                localStorage.setItem('grades', JSON.stringify(gradeList));
                showNotification('Grade recorded!');
                e.target.reset();
                renderDataTables();
            });

            document.getElementById('examForm').addEventListener('submit', (e) => {
                e.preventDefault();
                examList.push({
                    subject: document.getElementById('examSubject').value,
                    date: document.getElementById('examDate').value
                });
                localStorage.setItem('exams', JSON.stringify(examList));
                showNotification('Exam scheduled!');
                e.target.reset();
                renderDataTables();
            });

            document.getElementById('eventForm').addEventListener('submit', (e) => {
                e.preventDefault();
                eventList.push({
                    title: document.getElementById('eventTitle').value,
                    date: document.getElementById('eventDate').value
                });
                localStorage.setItem('events', JSON.stringify(eventList));
                showNotification('Event added!');
                e.target.reset();
                renderDataTables();
            });

            document.getElementById('feedbackForm').addEventListener('submit', (e) => {
                e.preventDefault();
                feedbackList.push({
                    parent: currentUser.id,
                    text: document.getElementById('feedbackText').value,
                    date: new Date().toISOString().split('T')[0]
                });
                localStorage.setItem('feedback', JSON.stringify(feedbackList));
                showNotification('Feedback submitted!');
                e.target.reset();
                renderDataTables();
            });
        }

        function renderDataTables() {
            if (currentUser.role === 'Parent') {
                const studentNumber = currentUser.id.replace('P', '');
                const studentId = `S${studentNumber}`;

                const studentAttendance = attendanceList.filter(a => 
                    a.student === studentId || a.student === studentNumber
                );
                
                const studentGrades = gradeList.filter(g => 
                    g.student === studentId || g.student === studentNumber
                );

                const normalizedAttendance = studentAttendance.map(item => ({
                    ...item,
                    student: item.student.startsWith('S') ? item.student : `S${item.student}`
                }));

                const normalizedGrades = studentGrades.map(item => ({
                    ...item,
                    student: item.student.startsWith('S') ? item.student : `S${item.student}`
                }));

                document.getElementById('attendanceView').innerHTML = `
                    <div class="performance-metric">
                        <div class="metric-card">
                            <h3>Attendance Percentage</h3>
                            <p>${calculateAttendancePercentage(normalizedAttendance)}%</p>
                        </div>
                        <div class="metric-card">
                            <h3>Total Subjects</h3>
                            <p>${new Set(normalizedGrades.map(g => g.subject)).size}</p>
                        </div>
                        <div class="metric-card">
                            <h3>Average Grade</h3>
                            <p>${calculateAverageGrade(normalizedGrades)}</p>
                        </div>
                    </div>
                    ${generateTable(normalizedAttendance, ['date', 'status'], 'attendance')}
                `;

                document.getElementById('gradesView').innerHTML = generateTable(normalizedGrades, ['subject', 'grade'], 'grades');
                document.getElementById('examView').innerHTML = generateTable(examList, ['subject', 'date'], 'exams');
                document.getElementById('eventView').innerHTML = generateTable(eventList, ['title', 'date'], 'events');
            } else {
                document.getElementById('attendanceView').innerHTML = generateTable(attendanceList, ['student', 'date', 'status'], 'attendance');
                document.getElementById('gradesView').innerHTML = generateTable(gradeList, ['student', 'subject', 'grade'], 'grades');
                document.getElementById('examView').innerHTML = generateTable(examList, ['subject', 'date'], 'exams');
                document.getElementById('eventView').innerHTML = generateTable(eventList, ['title', 'date'], 'events');
            }
            document.getElementById('feedbackView').innerHTML = generateTable(feedbackList, ['parent', 'text', 'date'], 'feedback');
        }

        function calculateAttendancePercentage(attendance) {
            if (attendance.length === 0) return 0;
            const presentCount = attendance.filter(a => a.status === 'Present').length;
            return Math.round((presentCount / attendance.length) * 100);
        }

        function calculateAverageGrade(grades) {
            if (grades.length === 0) return 'N/A';
            const validGrades = grades.filter(g => !isNaN(g.grade));
            if (validGrades.length === 0) return 'N/A';
            const total = validGrades.reduce((sum, g) => sum + parseFloat(g.grade), 0);
            return (total / validGrades.length).toFixed(1);
        }

        function generateTable(data, columns, type) {
            if (data.length === 0) return '<p>No data available</p>';
            
            const rows = data.map((item, index) => `
                <tr>
                    ${columns.map(col => `<td>${item[col]}</td>`).join('')}
                    ${currentUser.role === 'Faculty' ? `
                    <td>
                        <button class="delete-btn" onclick="deleteEntry('${type}', ${index})">Delete</button>
                    </td>` : ''}
                </tr>
            `).join('');

            const headers = columns.map(col => `<th>${col.charAt(0).toUpperCase() + col.slice(1)}</th>`).join('');
            
            return `
                <table>
                    <thead>
                        <tr>
                            ${headers}
                            ${currentUser.role === 'Faculty' ? '<th>Action</th>' : ''}
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            `;
        }

        function deleteEntry(type, index) {
            const lists = {
                attendance: attendanceList,
                grades: gradeList,
                exams: examList,
                events: eventList,
                feedback: feedbackList
            };

            if (confirm('Are you sure you want to delete this entry?')) {
                lists[type].splice(index, 1);
                localStorage.setItem(type, JSON.stringify(lists[type]));
                renderDataTables();
                showNotification('Entry deleted successfully!');
            }
        }

        function showNotification(message, type = 'success', duration = 3000) {
            const notification = document.getElementById('notification');
            notification.className = `notification ${type} show`;
            notification.textContent = message;
            setTimeout(() => notification.classList.remove('show'), duration);
        }

        document.addEventListener('DOMContentLoaded', () => {
            setupNavigation();
            setupFormHandlers();
            
            const savedUser = JSON.parse(localStorage.getItem('currentUser'));
            if (savedUser) {
                currentUser = savedUser;
                document.getElementById('loginContainer').classList.add('hidden');
                document.getElementById('app').classList.remove('hidden');
                customizeForRole();
                const defaultSection = currentUser.role === 'Parent' ? 'grades' : 'attendance';
                switchSection(defaultSection);
                const activeLink = document.querySelector(`.nav-link[data-section="${defaultSection}"]`);
                if (activeLink) setActive(activeLink);
                renderDataTables();
            }
        });
