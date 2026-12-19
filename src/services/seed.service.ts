import type { AppData, Student, Teacher, Administrator, Department, Program, Course, Enrollment, AttendanceRecord, Examination, Grade, TimetableEntry, Classroom, FeeStructure, Payment, Announcement, AppNotification, Settings, Book, BorrowRecord, Discount, Invoice, AdmissionApplication, StudentDocument, StudentTransfer, StaffQualification, StaffAttendanceRecord, Parent, Tenant } from '@/types'
import { uid } from '@/lib/utils'

const id = (p: string, n: number) => `${p}-${String(n).padStart(4,'0')}`
const now = '2026-09-01T08:00:00.000Z'
const ts = (d: string) => new Date(d).toISOString()

const firstM = ['Abel','Bereket','Dawit','Eyob','Fitsum','Getachew','Henok','Isayas','Kaleb','Lulseged','Mikiyas','Nahom','Robel','Samuel','Tewodros','Yared','Yonatan','Zelalem']
const firstF = ['Aster','Bethlehem','Dagmawit','Eden','Frehiwot','Genet','Hanna','Hirut','Kidist','Liya','Mahlet','Mekdes','Rahel','Ruth','Sara','Selam','Sosina','Tsion']
const middle = ['Abebe','Alemu','Bekele','Demissie','Fekadu','Gebre','Haile','Kebede','Lemma','Mamo','Mengistu','Tadesse','Tesfaye','Wolde','Worku']
const last = ['Abate','Admassu','Assefa','Ayalew','Belay','Berhanu','Desta','Endale','Gebremariam','Getahun','Girma','Hailu','Kassa','Mekonnen','Negash','Tulu']

function pick<T>(arr: T[], i: number) { return arr[i % arr.length] }
function phone(i: number) { return `+251 9${(10 + (i%80)).toString().padStart(2,'0')} ${(100 + (i*7)%900)} ${(1000 + (i*13)%9000)}` }

export function createSeedData(): AppData {
  const settings: Settings = {
    collegeName: 'Zion Technology College',
    logoText: 'ZTC',
    address: 'Bole Sub-city, Woreda 03, Addis Ababa, Ethiopia',
    email: 'info@ziontech.edu.et',
    phone: '+251 11 667 4500',
    website: 'www.ziontech.edu.et',
    academicYear: '2026/2027',
    semester: 'Semester I',
    gradingScale: [
      { grade: 'A+', min: 90, max: 100, points: 4.0 },
      { grade: 'A', min: 85, max: 89, points: 4.0 },
      { grade: 'A-', min: 80, max: 84, points: 3.75 },
      { grade: 'B+', min: 75, max: 79, points: 3.5 },
      { grade: 'B', min: 70, max: 74, points: 3.0 },
      { grade: 'B-', min: 65, max: 69, points: 2.75 },
      { grade: 'C+', min: 60, max: 64, points: 2.5 },
      { grade: 'C', min: 50, max: 59, points: 2.0 },
      { grade: 'D', min: 45, max: 49, points: 1.0 },
      { grade: 'F', min: 0, max: 44, points: 0.0 },
    ],
    attendanceRules: { lateThresholdMinutes: 15, minimumAttendancePercent: 75 },
    finance: { penaltyPerDay: 10, currency: 'ETB' },
    permissions: {},
    appearance: { theme: 'light', sidebarCollapsed: false },
    currentRole: 'Super Administrator',
    libraryIncidentsSeen: 0,
    currentSession: null,
  }

  const departments: Department[] = [
    { id: id('dep',1), code:'CS', name:'Computer Science', headTeacherId: id('tch',1), description:'Software development, algorithms, and computing systems.', status:'Active', createdAt:now, updatedAt:now },
    { id: id('dep',2), code:'IT', name:'Information Technology', headTeacherId: id('tch',3), description:'Networking, infrastructure, and applied IT services.', status:'Active', createdAt:now, updatedAt:now },
    { id: id('dep',3), code:'BA', name:'Business Administration', headTeacherId: id('tch',5), description:'Management, entrepreneurship, and business operations.', status:'Active', createdAt:now, updatedAt:now },
    { id: id('dep',4), code:'ACC', name:'Accounting & Finance', headTeacherId: id('tch',7), description:'Accounting, auditing, and financial management.', status:'Active', createdAt:now, updatedAt:now },
    { id: id('dep',5), code:'EE', name:'Electrical Engineering', headTeacherId: id('tch',9), description:'Electronics, power systems, and embedded technologies.', status:'Active', createdAt:now, updatedAt:now },
  ]

  const programs: Program[] = [
    { id:id('prg',1), code:'BSC-CS', name:'BSc Computer Science', departmentId:id('dep',1), description:'Core computer science degree.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',2), code:'BSC-SE', name:'BSc Software Engineering', departmentId:id('dep',1), description:'Professional software engineering program.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',3), code:'BSC-IT', name:'BSc Information Technology', departmentId:id('dep',2), description:'Applied IT and infrastructure.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',4), code:'DIP-NET', name:'Diploma in Networking', departmentId:id('dep',2), description:'Practical networking and systems administration.', duration:'2 Years', level:'Diploma', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',5), code:'BBA', name:'BBA Business Administration', departmentId:id('dep',3), description:'Business leadership and management.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',6), code:'DIP-MKT', name:'Diploma in Marketing', departmentId:id('dep',3), description:'Marketing and sales practice.', duration:'2 Years', level:'Diploma', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',7), code:'BA-ACC', name:'BA Accounting & Finance', departmentId:id('dep',4), description:'Accounting and financial reporting.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',8), code:'DIP-ACC', name:'Diploma in Accounting', departmentId:id('dep',4), description:'Practical accounting skills.', duration:'2 Years', level:'Diploma', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',9), code:'BSC-EE', name:'BSc Electrical Engineering', departmentId:id('dep',5), description:'Electrical and electronic systems.', duration:'4 Years', level:'Degree', status:'Active', createdAt:now, updatedAt:now },
    { id:id('prg',10), code:'DIP-ELEC', name:'Diploma in Electronics', departmentId:id('dep',5), description:'Electronics maintenance and design.', duration:'2 Years', level:'Diploma', status:'Active', createdAt:now, updatedAt:now },
  ]

  const teacherData: Array<[string,string,string,string,string,string,string,string]> = [
    ['M','Solomon','Bekele','Haile','CS','Software Engineering','MSc Computer Science','2018-09-01'],
    ['F','Hanna','Tadesse','Mekonnen','CS','Data Structures','PhD Computer Science','2019-02-15'],
    ['M','Yohannes','Kebede','Desta','IT','Network Administration','MSc Information Systems','2017-08-20'],
    ['F','Meron','Alemu','Girma','IT','Cybersecurity','MSc Cybersecurity','2020-01-10'],
    ['M','Daniel','Worku','Assefa','BA','Business Management','MBA','2016-09-05'],
    ['F','Selamawit','Lemma','Belay','BA','Marketing','MBA Marketing','2021-03-01'],
    ['M','Tesfaye','Mamo','Kassa','ACC','Financial Accounting','MSc Accounting','2015-10-12'],
    ['F','Rahel','Demissie','Endale','ACC','Auditing','MSc Finance','2019-07-01'],
    ['M','Biruk','Fekadu','Tulu','EE','Power Systems','MSc Electrical Engineering','2018-01-15'],
    ['F','Lidya','Haile','Negash','EE','Embedded Systems','MSc Electronics','2020-09-01'],
    ['M','Samuel','Getachew','Wolde','CS','Web Technologies','MSc Software Engineering','2022-02-01'],
    ['F','Eyerusalem','Abebe','Ayalew','BA','Entrepreneurship','MBA','2023-01-09'],
  ]
  const depByCode: Record<string,string> = { CS:id('dep',1), IT:id('dep',2), BA:id('dep',3), ACC:id('dep',4), EE:id('dep',5) }
  const teachers: Teacher[] = teacherData.map((t, i) => ({
    id: id('tch', i+1), teacherId: `ZTC-T-${String(1001+i)}`, firstName:t[1], middleName:t[2], lastName:t[3], gender: t[0]==='M'?'Male':'Female',
    dateOfBirth: `198${i%8}-0${(i%9)+1}-15`, email: `${t[1].toLowerCase()}.${t[3].toLowerCase()}@ziontech.edu.et`, phone: phone(i+20),
    address: ['Bole, Addis Ababa','Kazanchis, Addis Ababa','CMC, Addis Ababa','Piassa, Addis Ababa','Megenagna, Addis Ababa'][i%5],
    departmentId: depByCode[t[4]], specialization:t[5], qualification:t[6], employmentDate:t[7],
    status: i === 10 ? 'On Leave' : 'Active', password: 'teacher123', createdAt: now, updatedAt: now,
  }))

  const tenants: Tenant[] = [
    {
      id: id('ten', 1),
      name: 'Zion Technology College',
      type: 'college',
      features: {
        parentPortal: false,  
        messaging: false,
        transport: false,     
        hostel: true,
        research: true,
        library: true
      },
      logoText: 'ZTC',
      address: 'Addis Ababa, Ethiopia',
      email: 'info@ziontech.edu.et',
      phone: '+251-11-XXX-XXXX',
      website: 'www.ziontech.edu.et',
      status: 'Active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: id('ten', 2),
      name: 'ABC High School',
      type: 'high_school',
      features: {
        parentPortal: true,   
        messaging: true,
        transport: true,      
        hostel: false,
        research: false,
        library: true
      },
      logoText: 'ABC',
      address: 'Addis Ababa, Ethiopia',
      email: 'info@abchighschool.edu.et',
      phone: '+251-11-YYY-YYYY',
      website: 'www.abchighschool.edu.et',
      status: 'Active',
      createdAt: now,
      updatedAt: now
    }
  ]

  const tenantId1 = tenants[0].id  
  const tenantId2 = tenants[1].id  

  const admins: Administrator[] = [
    { id:id('adm',0), adminId:'PLATFORM-001', fullName:'Platform Administrator', email:'platform@admin.com', phone:phone(0), position:'Platform Admin', role:'Platform Admin' as any, departmentId:undefined, employmentDate:'2024-01-01', status:'Active', password:'platform123', createdAt:now, updatedAt:now },
    { id:id('adm',1), adminId:'ZTC-A-1001', fullName:'Ato Girma Wolde Mariam', email:'girma.wolde@ziontech.edu.et', phone:phone(1), position:'College Director', role:'Super Administrator', departmentId:undefined, employmentDate:'2014-01-10', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',2), adminId:'ZTC-A-1002', fullName:'W/ro Almaz Bekele Tessema', email:'almaz.bekele@ziontech.edu.et', phone:phone(2), position:'Academic Dean', role:'Academic Dean' as any, departmentId:undefined, employmentDate:'2016-06-01', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',3), adminId:'ZTC-A-1003', fullName:'Ato Mulugeta Assefa Demeke', email:'mulugeta.assefa@ziontech.edu.et', phone:phone(3), position:'Registrar Head', role:'Registrar', departmentId:undefined, employmentDate:'2017-09-15', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',4), adminId:'ZTC-A-1004', fullName:'W/ro Tigist Hailu Kebede', email:'tigist.hailu@ziontech.edu.et', phone:phone(4), position:'Finance Manager', role:'Finance Administrator', departmentId:id('dep',4), employmentDate:'2018-03-20', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',5), adminId:'ZTC-A-1005', fullName:'Ato Kirubel Tadesse Yilma', email:'kirubel.tadesse@ziontech.edu.et', phone:phone(5), position:'IT Department Head', role:'Department Head', departmentId:id('dep',2), employmentDate:'2019-11-01', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',6), adminId:'ZTC-A-1006', fullName:'W/ro Aster Tesfaye Gebre', email:'aster.tesfaye@ziontech.edu.et', phone:phone(6), position:'HR & Institution Administrator', role:'Institution Administrator', departmentId:undefined, employmentDate:'2015-04-01', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',7), adminId:'ZTC-A-1007', fullName:'Ato Yohannes Kebede Alemu', email:'yohannes.kebede@ziontech.edu.et', phone:phone(7), position:'Head Librarian', role:'Librarian', departmentId:undefined, employmentDate:'2020-03-01', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
    { id:id('adm',8), adminId:'ZTC-A-1008', fullName:'Ato Dawit Negash Beyene', email:'dawit.negash@ziontech.edu.et', phone:phone(8), position:'Logistics Manager', role:'Logistics Manager' as any, departmentId:undefined, employmentDate:'2021-02-10', status:'Active', password:'admin123', createdAt:now, updatedAt:now },
  ]

  const students: Student[] = Array.from({length: 50}, (_, i) => {
    const male = i % 2 === 0
    const fn = male ? pick(firstM, i) : pick(firstF, i)
    const mn = pick(middle, i + 2)
    const ln = pick(last, i + 3)
    const deptIdx = i % 5
    const progByDept = [[0,1],[2,3],[4,5],[6,7],[8,9]][deptIdx]
    const prog = programs[progByDept[i % 2]]
    const year = ['Year 1','Year 2','Year 3','Year 4'][i % 4]
    const sem = i % 2 === 0 ? 'Semester I' : 'Semester II'
    const statuses: Student['status'][] = ['Active','Active','Active','Active','Pending','Completed','Withdrawn','Suspended','Graduated']
    const status = statuses[i % statuses.length]
    return {
      id: id('stu', i+1), studentId: `ZTC-2026-${String(1001+i)}`, firstName: fn, middleName: mn, lastName: ln, gender: male?'Male':'Female',
      dateOfBirth: `200${i%6}-0${(i%9)+1}-${10 + (i%18)}`, nationality:'Ethiopian', email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@student.ziontech.edu.et`,
      phone: phone(i+50), address: ['Addis Ababa, Bole','Addis Ababa, Yeka','Addis Ababa, Arada','Adama, Oromia','Hawassa, Sidama','Bahir Dar, Amhara','Mekelle, Tigray'][i%7],
      departmentId: departments[deptIdx].id, programId: prog.id, academicYear: '2026/2027', semester: sem,
      enrollmentDate: `2026-0${(i%8)+1}-${String(5 + (i%20)).padStart(2,'0')}`, status,
      emergencyName: `${pick(firstM, i+5)} ${pick(last, i+1)}`, emergencyRelation: ['Father','Mother','Guardian','Sibling'][i%4], emergencyPhone: phone(i+200),
      guardianName: `${pick(firstM, i+9)} ${pick(last, i+4)}`, guardianRelation: ['Father','Mother','Uncle','Aunt'][i%4], guardianPhone: phone(i+300),
      previousSchool: ['Addis Ababa Secondary School','Menelik II Secondary School','Adama Science High School','Hawassa Preparatory School','Bahir Dar Giyon School'][i%5],
      previousQualification: ['Ethiopian Secondary School Certificate','Grade 12 Completion Certificate','TVET Level IV Certificate','International Baccalaureate Diploma'][i%4],
      previousCompletionYear: `202${i%4}`,
      password: 'student123', createdAt: now, updatedAt: now,
    }
  })

  const courses: Course[] = [
    { id:id('crs',1), code:'CS101', name:'Introduction to Programming', description:'Fundamentals of programming using Python.', departmentId:id('dep',1), programId:id('prg',1), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',1), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',2), code:'CS201', name:'Data Structures and Algorithms', description:'Core data structures and algorithm analysis.', departmentId:id('dep',1), programId:id('prg',1), creditHours:4, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',2), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',3), code:'SE301', name:'Software Engineering Principles', description:'Software lifecycle, design, and quality.', departmentId:id('dep',1), programId:id('prg',2), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',1), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',4), code:'SE302', name:'Web Application Development', description:'Modern full-stack web development.', departmentId:id('dep',1), programId:id('prg',2), creditHours:3, semester:'Semester II', academicYear:'2026/2027', teacherId:id('tch',11), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',5), code:'IT101', name:'Fundamentals of IT', description:'Introduction to information technology.', departmentId:id('dep',2), programId:id('prg',3), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',3), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',6), code:'IT202', name:'Computer Networks', description:'Networking concepts and protocols.', departmentId:id('dep',2), programId:id('prg',3), creditHours:4, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',3), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',7), code:'IT305', name:'Cybersecurity Fundamentals', description:'Security principles and practices.', departmentId:id('dep',2), programId:id('prg',3), creditHours:3, semester:'Semester II', academicYear:'2026/2027', teacherId:id('tch',4), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',8), code:'NET201', name:'Network Installation & Config', description:'Practical network setup and administration.', departmentId:id('dep',2), programId:id('prg',4), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',4), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',9), code:'BA101', name:'Principles of Management', description:'Foundations of business management.', departmentId:id('dep',3), programId:id('prg',5), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',5), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',10), code:'BA210', name:'Organizational Behavior', description:'Human behavior in organizations.', departmentId:id('dep',3), programId:id('prg',5), creditHours:3, semester:'Semester II', academicYear:'2026/2027', teacherId:id('tch',5), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',11), code:'MKT201', name:'Marketing Fundamentals', description:'Core marketing concepts and strategy.', departmentId:id('dep',3), programId:id('prg',6), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',6), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',12), code:'BA305', name:'Entrepreneurship', description:'Starting and managing new ventures.', departmentId:id('dep',3), programId:id('prg',5), creditHours:2, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',12), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',13), code:'ACC101', name:'Principles of Accounting', description:'Introduction to financial accounting.', departmentId:id('dep',4), programId:id('prg',7), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',7), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',14), code:'ACC201', name:'Cost Accounting', description:'Cost measurement and analysis.', departmentId:id('dep',4), programId:id('prg',7), creditHours:3, semester:'Semester II', academicYear:'2026/2027', teacherId:id('tch',7), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',15), code:'ACC305', name:'Auditing Principles', description:'Audit process and standards.', departmentId:id('dep',4), programId:id('prg',7), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',8), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',16), code:'ACC102', name:'Basic Bookkeeping', description:'Practical bookkeeping for diploma students.', departmentId:id('dep',4), programId:id('prg',8), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',8), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',17), code:'EE101', name:'Circuit Analysis', description:'Fundamentals of electrical circuits.', departmentId:id('dep',5), programId:id('prg',9), creditHours:4, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',9), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',18), code:'EE201', name:'Digital Electronics', description:'Digital logic and systems.', departmentId:id('dep',5), programId:id('prg',9), creditHours:3, semester:'Semester II', academicYear:'2026/2027', teacherId:id('tch',10), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',19), code:'EE305', name:'Embedded Systems', description:'Microcontrollers and embedded design.', departmentId:id('dep',5), programId:id('prg',9), creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',10), status:'Active', createdAt:now, updatedAt:now },
    { id:id('crs',20), code:'ELEC201', name:'Electronics Workshop', description:'Hands-on electronics practice.', departmentId:id('dep',5), programId:id('prg',10), creditHours:2, semester:'Semester I', academicYear:'2026/2027', teacherId:id('tch',9), status:'Active', createdAt:now, updatedAt:now },
  ]

  const enrollments: Enrollment[] = []
  let en = 1
  for (const stu of students) {
    const progCourses = courses.filter(c => c.programId === stu.programId)
    const pickCount = Math.min(progCourses.length, stu.status === 'Completed' ? 2 : 3)
    for (let k=0; k<pickCount; k++) {
      const course = progCourses[k % progCourses.length]
      enrollments.push({
        id: id('enr', en++), studentId: stu.id, courseId: course.id, programId: stu.programId,
        academicYear: '2026/2027', semester: course.semester, enrollmentDate: stu.enrollmentDate,
        section: course.semester === 'Semester I' ? (stu.status === 'Graduated' ? 'Section A' : 'Section B') : 'Section A',
        status: stu.status === 'Withdrawn' ? 'Withdrawn' : stu.status === 'Completed' || stu.status === 'Graduated' ? 'Completed' : stu.status === 'Pending' || stu.status === 'Suspended' ? 'Pending' : 'Active',
        createdAt: now, updatedAt: now,
      })
    }
  }

const attendance: AttendanceRecord[] = []
  const classDays = ['2026-10-20','2026-10-21','2026-10-22','2026-10-23','2026-10-24','2026-10-27','2026-10-28','2026-10-29','2026-10-30','2026-10-31']
  let at = 1
  for (const course of courses.slice(0, 12)) {
    const enrolled = enrollments.filter(e => e.courseId === course.id && e.status !== 'Withdrawn').slice(0, 10)
    for (const day of classDays) {
      for (let i=0;i<enrolled.length;i++) {
        const roll = (i + day.charCodeAt(9) + Number(course.id.slice(-1))) % 20
        const status = roll < 14 ? 'Present' : roll < 16 ? 'Absent' : roll < 18 ? 'Late' : 'Excused'
        attendance.push({ id: id('att', at++), date: day, courseId: course.id, departmentId: course.departmentId, studentId: enrolled[i].studentId, status, createdAt: now, updatedAt: now })
      }
    }
  }

  const examinations: Examination[] = []
  const examTypes: Examination['type'][] = ['Quiz','Midterm','Final']
  let ex = 1
  for (const course of courses.slice(0, 10)) {
    for (const type of examTypes) {
      const d = type === 'Quiz' ? '2026-10-15' : type === 'Midterm' ? '2026-11-10' : '2027-01-20'
      examinations.push({ id:id('exm',ex), name:`${course.code} ${type}`, courseId:course.id, type, date:d, maxMarks: type==='Quiz'?20:type==='Midterm'?40:100, academicYear:'2026/2027', semester:course.semester, status: type==='Final'?'Scheduled':'Completed', createdAt:now, updatedAt:now })
      ex++
    }
  }
  
  const onlineExam1: Examination = {
    id: id('exm', ex++),
    name: 'Introduction to Programming - Online Quiz',
    courseId: id('crs', 1), // First computer science course
    type: 'Quiz',
    date: '2026-12-20',
    maxMarks: 30,
    academicYear: '2026/2027',
    semester: 'Semester I',
    status: 'Scheduled',
    isOnline: true,
    duration: 30,
    instructions: 'Answer all questions. No use of external materials. Good luck!',
    questions: [
      {
        id: uid('q'),
        type: 'Multiple Choice',
        question: 'What is a variable in programming?',
        points: 10,
        options: ['A storage location for data', 'A type of loop', 'A function', 'A class'],
        correctAnswer: 0
      },
      {
        id: uid('q'),
        type: 'True/False',
        question: 'Python is a compiled programming language.',
        points: 5,
        options: ['True', 'False'],
        correctAnswer: 1
      },
      {
        id: uid('q'),
        type: 'Multiple Choice',
        question: 'Which of the following is used to comment code in Python?',
        points: 10,
        options: ['// comment', '/* comment */', '# comment', '<!-- comment -->'],
        correctAnswer: 2
      },
      {
        id: uid('q'),
        type: 'Short Answer',
        question: 'What does CPU stand for?',
        points: 5
      }
    ],
    createdAt: now,
    updatedAt: now
  }
  
  const onlineExam2: Examination = {
    id: id('exm', ex++),
    name: 'Data Structures - Midterm Online Exam',
    courseId: id('crs', 2), // Second computer science course
    type: 'Midterm',
    date: '2026-12-22',
    maxMarks: 50,
    academicYear: '2026/2027',
    semester: 'Semester I',
    status: 'Scheduled',
    isOnline: true,
    duration: 60,
    instructions: 'Read each question carefully. Show your work for partial credit. No collaboration allowed.',
    questions: [
      {
        id: uid('q'),
        type: 'Multiple Choice',
        question: 'What is the time complexity of binary search?',
        points: 10,
        options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
        correctAnswer: 1
      },
      {
        id: uid('q'),
        type: 'Multiple Choice',
        question: 'Which data structure uses LIFO (Last In First Out)?',
        points: 10,
        options: ['Queue', 'Stack', 'Array', 'Tree'],
        correctAnswer: 1
      },
      {
        id: uid('q'),
        type: 'True/False',
        question: 'A linked list can grow dynamically in size.',
        points: 5,
        options: ['True', 'False'],
        correctAnswer: 0
      },
      {
        id: uid('q'),
        type: 'Short Answer',
        question: 'Name two advantages of using a linked list over an array.',
        points: 10
      },
      {
        id: uid('q'),
        type: 'Essay',
        question: 'Explain the difference between a stack and a queue. Provide real-world examples of each.',
        points: 15
      }
    ],
    createdAt: now,
    updatedAt: now
  }
  
  examinations.push(onlineExam1, onlineExam2)

  const grades: Grade[] = []
  let gr = 1
  for (const exam of examinations) {
    if (exam.status !== 'Completed') continue
    const enrolled = enrollments.filter(e => e.courseId === exam.courseId && e.status !== 'Withdrawn').slice(0, 6)
    for (let i=0;i<enrolled.length;i++) {
      const base = 45 + ((i * 9 + Number(exam.id.slice(-1)) * 7) % 50)
      const marks = Math.min(exam.maxMarks, Math.round((base / 100) * exam.maxMarks))
      grades.push({ id:id('grd', gr++), examId: exam.id, studentId: enrolled[i].studentId, courseId: exam.courseId, marks, createdAt:now, updatedAt:now })
    }
  }

  const classrooms: Classroom[] = [
    { id:id('room',1), roomId:'ZTC-R-101', name:'Room A-101', building:'Block A', floor:'Ground', capacity:40, type:'Lecture Hall', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',2), roomId:'ZTC-R-102', name:'Room A-102', building:'Block A', floor:'Ground', capacity:35, type:'Lecture Hall', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',3), roomId:'ZTC-R-201', name:'Room A-201', building:'Block A', floor:'1st', capacity:45, type:'Lecture Hall', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',4), roomId:'ZTC-R-301', name:'Computer Lab 1', building:'Block B', floor:'1st', capacity:30, type:'Computer Lab', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',5), roomId:'ZTC-R-302', name:'Computer Lab 2', building:'Block B', floor:'1st', capacity:30, type:'Computer Lab', status:'Maintenance', createdAt:now, updatedAt:now },
    { id:id('room',6), roomId:'ZTC-R-401', name:'Networking Lab', building:'Block B', floor:'2nd', capacity:25, type:'Lab', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',7), roomId:'ZTC-R-501', name:'Electronics Lab', building:'Block C', floor:'Ground', capacity:25, type:'Lab', status:'Available', createdAt:now, updatedAt:now },
    { id:id('room',8), roomId:'ZTC-R-601', name:'Conference Hall', building:'Block A', floor:'2nd', capacity:80, type:'Hall', status:'Available', createdAt:now, updatedAt:now },
  ]

  const timetables: TimetableEntry[] = [
    { id:id('tt',1), courseId:id('crs',1), teacherId:id('tch',1), classroomId:id('room',4), departmentId:id('dep',1), programId:id('prg',1), day:'Monday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',2), courseId:id('crs',2), teacherId:id('tch',2), classroomId:id('room',1), departmentId:id('dep',1), programId:id('prg',1), day:'Monday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',3), courseId:id('crs',3), teacherId:id('tch',1), classroomId:id('room',2), departmentId:id('dep',1), programId:id('prg',2), day:'Tuesday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',4), courseId:id('crs',5), teacherId:id('tch',3), classroomId:id('room',3), departmentId:id('dep',2), programId:id('prg',3), day:'Monday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',5), courseId:id('crs',6), teacherId:id('tch',3), classroomId:id('room',6), departmentId:id('dep',2), programId:id('prg',3), day:'Tuesday', startTime:'10:30', endTime:'12:30', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',6), courseId:id('crs',8), teacherId:id('tch',4), classroomId:id('room',6), departmentId:id('dep',2), programId:id('prg',4), day:'Wednesday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',7), courseId:id('crs',9), teacherId:id('tch',5), classroomId:id('room',1), departmentId:id('dep',3), programId:id('prg',5), day:'Monday', startTime:'13:30', endTime:'15:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',8), courseId:id('crs',11), teacherId:id('tch',6), classroomId:id('room',2), departmentId:id('dep',3), programId:id('prg',6), day:'Tuesday', startTime:'13:30', endTime:'15:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',9), courseId:id('crs',12), teacherId:id('tch',12), classroomId:id('room',8), departmentId:id('dep',3), programId:id('prg',5), day:'Thursday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',10), courseId:id('crs',13), teacherId:id('tch',7), classroomId:id('room',3), departmentId:id('dep',4), programId:id('prg',7), day:'Monday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',11), courseId:id('crs',15), teacherId:id('tch',8), classroomId:id('room',2), departmentId:id('dep',4), programId:id('prg',7), day:'Wednesday', startTime:'13:30', endTime:'15:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',12), courseId:id('crs',16), teacherId:id('tch',8), classroomId:id('room',1), departmentId:id('dep',4), programId:id('prg',8), day:'Thursday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',13), courseId:id('crs',17), teacherId:id('tch',9), classroomId:id('room',7), departmentId:id('dep',5), programId:id('prg',9), day:'Tuesday', startTime:'08:30', endTime:'10:30', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',14), courseId:id('crs',19), teacherId:id('tch',10), classroomId:id('room',7), departmentId:id('dep',5), programId:id('prg',9), day:'Wednesday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',15), courseId:id('crs',20), teacherId:id('tch',9), classroomId:id('room',7), departmentId:id('dep',5), programId:id('prg',10), day:'Friday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',16), courseId:id('crs',1), teacherId:id('tch',1), classroomId:id('room',4), departmentId:id('dep',1), programId:id('prg',1), day:'Wednesday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',17), courseId:id('crs',2), teacherId:id('tch',2), classroomId:id('room',1), departmentId:id('dep',1), programId:id('prg',1), day:'Thursday', startTime:'13:30', endTime:'15:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',18), courseId:id('crs',6), teacherId:id('tch',3), classroomId:id('room',3), departmentId:id('dep',2), programId:id('prg',3), day:'Friday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',19), courseId:id('crs',13), teacherId:id('tch',7), classroomId:id('room',2), departmentId:id('dep',4), programId:id('prg',7), day:'Thursday', startTime:'10:30', endTime:'12:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
    { id:id('tt',20), courseId:id('crs',9), teacherId:id('tch',5), classroomId:id('room',8), departmentId:id('dep',3), programId:id('prg',5), day:'Friday', startTime:'13:30', endTime:'15:00', academicYear:'2026/2027', semester:'Semester I', createdAt:now, updatedAt:now },
  ]

  const fees: FeeStructure[] = [
    { id:id('fee',3), name:'Registration Fee', amount:1500, academicYear:'2026/2027', semester:'Semester I', type:'Registration', createdAt:now, updatedAt:now },
    { id:id('fee',4), name:'Laboratory Fee', amount:2000, academicYear:'2026/2027', semester:'Semester I', type:'Laboratory', createdAt:now, updatedAt:now },
    { id:id('fee',5), name:'Library & ICT Fee', amount:800, academicYear:'2026/2027', semester:'Semester I', type:'Other', createdAt:now, updatedAt:now },
    ...programs.map((prg, i) => ({
      id:id('fee',10+i), name:`Tuition Fee - ${prg.name}`, programId:prg.id,
      amount: prg.level === 'Diploma' ? 12500 : 18500, academicYear:'2026/2027', semester:'Semester I', type:'Tuition', createdAt:now, updatedAt:now,
    })),
  ]

  const payments: Payment[] = []
  const methods: Payment['method'][] = ['Cash','Bank Transfer','Mobile Money']
  let p = 1
  for (let i=0; i<40; i++) {
    const stu = students[i % students.length]
    const isDiploma = programs.find(pr => pr.id === stu.programId)?.level === 'Diploma'
    const tuition = isDiploma ? 12500 : 18500
    const type = i % 4 === 0 ? 'Registration Fee' : i % 4 === 1 ? 'Laboratory Fee' : 'Tuition Fee'
    const amount = type === 'Tuition Fee' ? (i % 3 === 0 ? tuition : Math.round(tuition * 0.6)) : type === 'Registration Fee' ? 1500 : 2000
    const status: Payment['status'] = type === 'Tuition Fee' && i % 3 !== 0 ? 'Partial' : i % 7 === 0 ? 'Pending' : 'Paid'
    payments.push({
      id:id('pay',p), paymentId:`ZTC-PAY-2026-${String(1000+p)}`, studentId: stu.id, feeType:type, amount, date:`2026-${String((i%6)+3).padStart(2,'0')}-${String((i%20)+5).padStart(2,'0')}`,
      method: methods[i%3], reference:`TXN-${20260000 + p*17}`, status, semester:'Semester I', academicYear:'2026/2027', createdAt:now, updatedAt:now
    })
    p++
  }

  const discounts: Discount[] = [
    { id:id('dis',1), studentId:id('stu',1), type:'Scholarship', name:'Merit Scholarship', amount:50, isPercentage:true, academicYear:'2026/2027', semester:'Semester I', reason:'Top entrance examination scores', approvedBy:'Registrar Office', status:'Active', createdAt:now, updatedAt:now },
    { id:id('dis',2), studentId:id('stu',2), type:'Scholarship', name:'Need-Based Scholarship', amount:8000, isPercentage:false, academicYear:'2026/2027', semester:'Semester I', reason:'Verified financial hardship', approvedBy:'Finance Office', status:'Active', createdAt:now, updatedAt:now },
    { id:id('dis',3), studentId:id('stu',3), type:'Discount', name:'Sibling Discount', amount:15, isPercentage:true, academicYear:'2026/2027', semester:'Semester I', reason:'Two siblings enrolled concurrently', approvedBy:'Finance Office', status:'Active', createdAt:now, updatedAt:now },
    { id:id('dis',4), studentId:id('stu',4), type:'Waiver', name:'Library Fee Waiver', amount:800, isPercentage:false, academicYear:'2026/2027', semester:'Semester I', reason:'Student library assistant', approvedBy:'Finance Office', status:'Active', createdAt:now, updatedAt:now },
    { id:id('dis',5), studentId:id('stu',5), type:'Scholarship', name:'Regional Excellence Scholarship', amount:25, isPercentage:true, academicYear:'2026/2027', semester:'Semester I', reason:'Regional examination topper', approvedBy:'Registrar Office', status:'Active', createdAt:now, updatedAt:now },
    { id:id('dis',6), studentId:id('stu',6), type:'Discount', name:'Early Registration Discount', amount:2000, isPercentage:false, academicYear:'2026/2027', semester:'Semester I', reason:'Registration paid before deadline', approvedBy:'Finance Office', status:'Inactive', createdAt:now, updatedAt:now },
  ]

  const confirmedPaymentTotal = (studentId: string) => payments.filter(p => p.studentId === studentId && p.status !== 'Pending').reduce((s, p) => s + p.amount, 0)
  const invoices: Invoice[] = students.slice(0, 10).map((stu, idx) => {
    const applicableFees = fees.filter(f => !f.programId || f.programId === stu.programId)
    const items = applicableFees.map(f => ({ description: f.name, amount: f.amount }))
    const totalAmount = items.reduce((s, i) => s + i.amount, 0)
    const discountAmount = discounts.filter(d => d.studentId === stu.id && d.status === 'Active')
      .reduce((s, d) => s + (d.isPercentage ? Math.round(totalAmount * d.amount / 100) : d.amount), 0)
    const netAmount = Math.max(0, totalAmount - discountAmount)
    const paidAmount = Math.min(confirmedPaymentTotal(stu.id), netAmount)
    const dueDate = idx % 3 === 0 ? '2026-10-30' : '2026-11-30'
    const overdueDays = Math.max(0, Math.floor((Date.now() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24)))
    const penaltyAmount = paidAmount >= netAmount ? 0 : overdueDays * 10
    const status: Invoice['status'] = paidAmount >= netAmount ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid'
    return { id:id('inv',idx+1), invoiceId:`ZTC-INV-${1001+idx}`, studentId: stu.id, items, totalAmount, discountAmount, netAmount, academicYear:'2026/2027', semester:'Semester I', dueDate, status, paidAmount, penaltyAmount, createdAt:now, updatedAt:now }
  })

  const admissions: AdmissionApplication[] = [
    { id:id('app',1), applicationId:'ZTC-APP-2001', firstName:'Hanna', middleName:'Girma', lastName:'Berhe', gender:'Female', dateOfBirth:'2006-04-12', nationality:'Ethiopian', email:'hanna.berhe@example.com', phone:'+251 911 223 344', address:'Addis Ababa', departmentId:id('dep',1), programId:id('prg',1), academicYear:'2026/2027', appliedDate:'2026-08-02', status:'Pending', createdAt:now, updatedAt:now },
    { id:id('app',2), applicationId:'ZTC-APP-2002', firstName:'Yonas', middleName:'Abebe', lastName:'Kebede', gender:'Male', dateOfBirth:'2005-11-03', nationality:'Ethiopian', email:'yonas.kebede@example.com', phone:'+251 912 445 566', address:'Adama', departmentId:id('dep',2), programId:id('prg',4), academicYear:'2026/2027', appliedDate:'2026-08-05', status:'Pending', createdAt:now, updatedAt:now },
    { id:id('app',3), applicationId:'ZTC-APP-2003', firstName:'Sara', middleName:'Tesfaye', lastName:'Mekonnen', gender:'Female', dateOfBirth:'2006-01-27', nationality:'Ethiopian', email:'sara.mekonnen@example.com', phone:'+251 913 667 788', address:'Addis Ababa', departmentId:id('dep',3), programId:id('prg',5), academicYear:'2026/2027', appliedDate:'2026-08-09', status:'Pending', createdAt:now, updatedAt:now },
    { id:id('app',4), applicationId:'ZTC-APP-2004', firstName:'Daniel', middleName:'Haile', lastName:'Wolde', gender:'Male', dateOfBirth:'2005-07-19', nationality:'Ethiopian', email:'daniel.wolde@example.com', phone:'+251 914 889 900', address:'Bishoftu', departmentId:id('dep',4), programId:id('prg',7), academicYear:'2026/2027', appliedDate:'2026-08-11', status:'Under Review', note:'Awaiting Grade 12 certificate verification.', createdAt:now, updatedAt:now },
    { id:id('app',5), applicationId:'ZTC-APP-2005', firstName:'Meron', middleName:'Tadesse', lastName:'Gebre', gender:'Female', dateOfBirth:'2006-02-14', nationality:'Ethiopian', email:'meron.gebre@example.com', phone:'+251 915 112 233', address:'Debre Zeit', departmentId:id('dep',1), programId:id('prg',2), academicYear:'2026/2027', appliedDate:'2026-07-21', status:'Accepted', createdAt:now, updatedAt:now },
    { id:id('app',6), applicationId:'ZTC-APP-2006', firstName:'Abel', middleName:'Negus', lastName:'Fikru', gender:'Male', dateOfBirth:'2005-09-30', nationality:'Ethiopian', email:'abel.fikru@example.com', phone:'+251 916 334 455', address:'Addis Ababa', departmentId:id('dep',5), programId:id('prg',9), academicYear:'2026/2027', appliedDate:'2026-07-25', status:'Accepted', createdAt:now, updatedAt:now },
    { id:id('app',7), applicationId:'ZTC-APP-2007', firstName:'Rahel', middleName:'Bekele', lastName:'Assefa', gender:'Female', dateOfBirth:'2006-06-08', nationality:'Ethiopian', email:'rahel.assefa@example.com', phone:'+251 917 556 677', address:'Modjo', departmentId:id('dep',3), programId:id('prg',6), academicYear:'2026/2027', appliedDate:'2026-07-14', status:'Rejected', note:'Incomplete application file.', createdAt:now, updatedAt:now },
    { id:id('app',8), applicationId:'ZTC-APP-2008', firstName:'Tesfaye', middleName:'Getachew', lastName:'Desta', gender:'Male', dateOfBirth:'2004-12-01', nationality:'Ethiopian', email:'tesfaye.desta@example.com', phone:'+251 918 778 899', address:'Nazret', departmentId:id('dep',4), programId:id('prg',8), academicYear:'2026/2027', appliedDate:'2026-07-08', status:'Rejected', note:'Program quota filled.', createdAt:now, updatedAt:now },
  ]

  const studentDocuments: StudentDocument[] = [
    { id:id('doc',1), studentId:id('stu',1), type:'Grade 12 Certificate', name:'Grade 12 Certificate - original', submittedDate:'2026-09-02', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',2), studentId:id('stu',1), type:'ID Copy', name:'National ID copy', submittedDate:'2026-09-02', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',3), studentId:id('stu',1), type:'Photo', name:'Passport-size photo', submittedDate:'2026-09-02', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',4), studentId:id('stu',2), type:'Grade 12 Certificate', name:'Grade 12 Certificate - copy', submittedDate:'2026-09-04', status:'Pending', createdAt:now, updatedAt:now },
    { id:id('doc',5), studentId:id('stu',2), type:'Photo', name:'Passport-size photo', submittedDate:'2026-09-04', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',6), studentId:id('stu',3), type:'Transcript', name:'Previous school transcript', submittedDate:'2026-09-06', status:'Pending', remarks:'Waiting registrar review.', createdAt:now, updatedAt:now },
    { id:id('doc',7), studentId:id('stu',3), type:'ID Copy', name:'National ID copy', submittedDate:'2026-09-06', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',8), studentId:id('stu',4), type:'Grade 12 Certificate', name:'Grade 12 Certificate', submittedDate:'', status:'Missing', remarks:'Not yet submitted.', createdAt:now, updatedAt:now },
    { id:id('doc',9), studentId:id('stu',4), type:'Photo', name:'Passport-size photo', submittedDate:'2026-09-08', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',10), studentId:id('stu',5), type:'Medical Form', name:'Medical clearance form', submittedDate:'2026-09-10', status:'Rejected', remarks:'Form expired, resubmission required.', createdAt:now, updatedAt:now },
    { id:id('doc',11), studentId:id('stu',6), type:'ID Copy', name:'Kebele ID copy', submittedDate:'2026-09-12', status:'Verified', createdAt:now, updatedAt:now },
    { id:id('doc',12), studentId:id('stu',6), type:'Transcript', name:'Transfer transcript', submittedDate:'2026-09-12', status:'Verified', createdAt:now, updatedAt:now },
  ]

  const transfers: StudentTransfer[] = [
    { id:id('trf',1), studentId:id('stu',7), fromProgramId:id('prg',3), toProgramId:id('prg',1), reason:'Requested shift to Computer Science after Semester I results.', date:'2026-10-15', status:'Completed', createdAt:now, updatedAt:now },
    { id:id('trf',2), studentId:id('stu',8), fromProgramId:id('prg',6), toProgramId:id('prg',5), reason:'Moved from Marketing diploma to Business Administration degree.', date:'2026-10-22', status:'Completed', createdAt:now, updatedAt:now },
  ]

  const staffQualifications: StaffQualification[] = [
    { id:id('sq',1), staffId:id('tch',1), staffType:'Teacher', degree:'MSc', field:'Computer Science', institution:'Addis Ababa University', completionYear:'2016', createdAt:now, updatedAt:now },
    { id:id('sq',2), staffId:id('tch',1), staffType:'Teacher', degree:'BSc', field:'Software Engineering', institution:'Jimma University', completionYear:'2013', createdAt:now, updatedAt:now },
    { id:id('sq',3), staffId:id('tch',3), staffType:'Teacher', degree:'MSc', field:'Information Systems', institution:'Bahir Dar University', completionYear:'2018', createdAt:now, updatedAt:now },
    { id:id('sq',4), staffId:id('tch',5), staffType:'Teacher', degree:'MBA', field:'Business Administration', institution:'Addis Ababa University', completionYear:'2017', createdAt:now, updatedAt:now },
    { id:id('sq',5), staffId:id('tch',7), staffType:'Teacher', degree:'MSc', field:'Accounting & Finance', institution:'Hawassa University', completionYear:'2019', createdAt:now, updatedAt:now },
    { id:id('sq',6), staffId:id('tch',9), staffType:'Teacher', degree:'MSc', field:'Electrical Engineering', institution:'Adama Science & Technology University', completionYear:'2015', createdAt:now, updatedAt:now },
    { id:id('sq',7), staffId:id('adm',2), staffType:'Administrator', degree:'MA', field:'Educational Leadership', institution:'Addis Ababa University', completionYear:'2014', createdAt:now, updatedAt:now },
    { id:id('sq',8), staffId:id('adm',6), staffType:'Administrator', degree:'MA', field:'Human Resource Management', institution:'Unity University', completionYear:'2012', createdAt:now, updatedAt:now },
  ]

  const staffAttendanceSeed: { staffId: string; staffType: 'Teacher' | 'Administrator' }[] = [
    ...teachers.slice(0, 8).map(t => ({ staffId: t.id, staffType: 'Teacher' as const })),
    ...admins.map(a => ({ staffId: a.id, staffType: 'Administrator' as const })),
  ]
  const staffAttendanceDates = ['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30']
  const staffAttendance: StaffAttendanceRecord[] = []
  let sa = 1
  staffAttendanceDates.forEach((date, di) => {
    staffAttendanceSeed.forEach((staff, si) => {
      const status: StaffAttendanceRecord['status'] = (di + si) % 11 === 0 ? 'Absent' : (di + si) % 7 === 0 ? 'Late' : (di + si) % 13 === 0 ? 'Leave' : 'Present'
      staffAttendance.push({ id:id('sa',sa++), date, staffId: staff.staffId, staffType: staff.staffType, status, note: status === 'Absent' ? 'Notified absence' : undefined, createdAt: now, updatedAt: now })
    })
  })

  const parents: Parent[] = [

    { id:id('par',1), parentId:'ZTC-P-1001', fullName:'Ato Ayalew Bekele Girma',      email:'ayalew.bekele@parent.ziontech.edu.et',   phone:phone(301), password:'parent123', studentIds:[id('stu',1)],             relationship:'Father',  address:'Addis Ababa, Bole',   createdAt:now, updatedAt:now },

    { id:id('par',2), parentId:'ZTC-P-1002', fullName:'W/ro Demissie Haile Tesfaye',  email:'demissie.haile@parent.ziontech.edu.et',  phone:phone(302), password:'parent123', studentIds:[id('stu',2)],             relationship:'Mother',  address:'Addis Ababa, Yeka',   createdAt:now, updatedAt:now },

    { id:id('par',3), parentId:'ZTC-P-1003', fullName:'Ato Fekadu Berhanu Wolde',     email:'fekadu.berhanu@parent.ziontech.edu.et',  phone:phone(303), password:'parent123', studentIds:[id('stu',3), id('stu',4)], relationship:'Uncle',   address:'Adama, Oromia',       createdAt:now, updatedAt:now },

    { id:id('par',4), parentId:'ZTC-P-1004', fullName:'W/ro Haile Endale Bekele',     email:'haile.endale@parent.ziontech.edu.et',    phone:phone(304), password:'parent123', studentIds:[id('stu',5)],             relationship:'Mother',  address:'Hawassa, Sidama',     createdAt:now, updatedAt:now },

    { id:id('par',5), parentId:'ZTC-P-1005', fullName:'W/ro Lemma Getahun Tesfaye',   email:'lemma.getahun@parent.ziontech.edu.et',   phone:phone(305), password:'parent123', studentIds:[id('stu',7), id('stu',8)], relationship:'Aunt',    address:'Bahir Dar, Amhara',   createdAt:now, updatedAt:now },
  ]

  const announcements: Announcement[] = [
    { id:id('ann',1), title:'Registration Open for 2026/2027 Semester I', description:'Registration for Semester I of the 2026/2027 academic year is now open. All students must complete registration by September 20, 2026.', category:'Academic', publishDate:'2026-09-01', audience:'Students', author:'Registrar Office', createdAt:now, updatedAt:now },
    { id:id('ann',2), title:'Midterm Examination Schedule Published', description:'The midterm examination schedule for all departments has been published. Please check your department notice board and the timetable section.', category:'Examination', publishDate:'2026-10-25', audience:'Everyone', author:'Academic Dean', createdAt:now, updatedAt:now },
    { id:id('ann',3), title:'Tuition Payment Deadline', description:'The deadline for Semester I tuition payment is October 30, 2026. Students with outstanding balances should contact the finance office.', category:'Financial', publishDate:'2026-10-10', audience:'Students', author:'Finance Office', createdAt:now, updatedAt:now },
    { id:id('ann',4), title:'Faculty Development Workshop', description:'A workshop on modern teaching methodologies will be held on November 5, 2026 in the Conference Hall.', category:'Events', publishDate:'2026-10-28', audience:'Teachers', author:'HR Office', createdAt:now, updatedAt:now },
    { id:id('ann',5), title:'Library System Maintenance', description:'The digital library system will undergo maintenance on Saturday, November 1, 2026 from 8:00 AM to 12:00 PM.', category:'General', publishDate:'2026-10-29', audience:'Everyone', author:'ICT Office', createdAt:now, updatedAt:now },
    { id:id('ann',6), title:'Computer Science Department Seminar', description:'The CS department will host a seminar on AI in Ethiopia on November 12, 2026. All CS students are encouraged to attend.', category:'Academic', publishDate:'2026-10-30', audience:'Specific Department', departmentId:id('dep',1), author:'CS Department', createdAt:now, updatedAt:now },
    { id:id('ann',7), title:'Final Exam Guidelines', description:'Final examinations will begin January 20, 2027. Students must carry their ID cards and exam admission slips.', category:'Examination', publishDate:'2026-12-15', audience:'Students', author:'Academic Dean', createdAt:now, updatedAt:now },
    { id:id('ann',8), title:'New Computer Lab Equipment Installed', description:'Computer Lab 1 has been upgraded with 30 new workstations. The lab is now open for scheduled classes.', category:'General', publishDate:'2026-09-15', audience:'Everyone', author:'ICT Office', createdAt:now, updatedAt:now },
    { id:id('ann',9), title:'Scholarship Application Window', description:'Merit-based scholarship applications are open until November 15, 2026. Apply through the registrar office.', category:'Financial', publishDate:'2026-10-05', audience:'Students', author:'Registrar Office', createdAt:now, updatedAt:now },
    { id:id('ann',10), title:'College Annual Career Fair', description:'Zion Technology College Annual Career Fair will be held on December 10, 2026. Industry partners and employers will be present.', category:'Events', publishDate:'2026-11-20', audience:'Everyone', author:'College Director', createdAt:now, updatedAt:now },
  ]

  const books: Book[] = [
    { id:id('bk',1), bookId:'ZTC-BK-1001', title:'Introduction to Algorithms', author:'Thomas H. Cormen', publisher:'MIT Press', isbn:'9780262033848', category:'Programming', totalCopies:5, availableCopies:4, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',2), bookId:'ZTC-BK-1002', title:'Clean Code', author:'Robert C. Martin', publisher:'Prentice Hall', isbn:'9780132350884', category:'Programming', totalCopies:3, availableCopies:2, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',3), bookId:'ZTC-BK-1003', title:'Computer Networking: A Top-Down Approach', author:'James F. Kurose', publisher:'Pearson', isbn:'9780133594140', category:'Networking', totalCopies:4, availableCopies:3, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',4), bookId:'ZTC-BK-1004', title:'Digital Design and Computer Architecture', author:'David Money Harris', publisher:'Morgan Kaufmann', isbn:'9780128000564', category:'Engineering', totalCopies:2, availableCopies:2, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',5), bookId:'ZTC-BK-1005', title:'Principles of Marketing', author:'Philip Kotler', publisher:'Pearson', isbn:'9780134494993', category:'Business', totalCopies:6, availableCopies:5, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',6), bookId:'ZTC-BK-1006', title:'Financial Accounting', author:'Jerry J. Weygandt', publisher:'Wiley', isbn:'9781119305798', category:'Accounting', totalCopies:4, availableCopies:4, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',7), bookId:'ZTC-BK-1007', title:'Database System Concepts', author:'Abraham Silberschatz', publisher:'McGraw-Hill', isbn:'9780078022159', category:'Programming', totalCopies:3, availableCopies:3, status:'Available', createdAt:now, updatedAt:now },
    { id:id('bk',8), bookId:'ZTC-BK-1008', title:'Entrepreneurship: Successfully Launching New Ventures', author:'Bruce R. Barringer', publisher:'Pearson', isbn:'9780134729534', category:'Business', totalCopies:3, availableCopies:3, status:'Available', createdAt:now, updatedAt:now },
  ]

  const borrowRecords: BorrowRecord[] = [
    { id:id('brw',1), borrowId:'ZTC-BRW-1001', bookId:id('bk',1), studentId:id('stu',1), borrowDate:'2026-10-01', dueDate:'2026-10-15', returnDate:'2026-10-14', status:'Returned', fine:0, createdAt:now, updatedAt:now },
    { id:id('brw',2), borrowId:'ZTC-BRW-1002', bookId:id('bk',2), studentId:id('stu',2), borrowDate:'2026-10-05', dueDate:'2026-10-19', status:'Overdue', fine:60, createdAt:now, updatedAt:now },
    { id:id('brw',3), borrowId:'ZTC-BRW-1003', bookId:id('bk',3), studentId:id('stu',3), borrowDate:'2026-10-10', dueDate:'2026-10-31', status:'Borrowed', fine:0, createdAt:now, updatedAt:now },
    { id:id('brw',4), borrowId:'ZTC-BRW-1004', bookId:id('bk',5), studentId:id('stu',4), borrowDate:'2026-10-12', dueDate:'2026-10-26', status:'Overdue', fine:25, createdAt:now, updatedAt:now },
    { id:id('brw',5), borrowId:'ZTC-BRW-1005', bookId:id('bk',6), studentId:id('stu',5), borrowDate:'2026-09-20', dueDate:'2026-10-04', returnDate:'2026-10-20', status:'Damaged', fine:500, createdAt:now, updatedAt:now },
    { id:id('brw',6), borrowId:'ZTC-BRW-1006', bookId:id('bk',7), studentId:id('stu',6), borrowDate:'2026-09-15', dueDate:'2026-09-29', returnDate:'2026-10-10', status:'Lost', fine:1000, createdAt:now, updatedAt:now },
  ]
  const notifications: AppNotification[] = [
    // Registrar notifications - about student registration
    { id:id('ntf',1), userId:id('adm',5), title:'New student registered', message:'Liya Tadesse Wolde has been registered in BSc Computer Science.', type:'info', read:false, link:'/students', createdAt:'2026-10-31T09:00:00.000Z', updatedAt:'2026-10-31T09:00:00.000Z' },
    
    // Finance Admin notifications - about payments
    { id:id('ntf',2), userId:id('adm',3), title:'Payment received', message:'Payment ZTC-PAY-2026-1020 was recorded successfully.', type:'success', read:false, link:'/finance', createdAt:'2026-10-31T08:30:00.000Z', updatedAt:'2026-10-31T08:30:00.000Z' },
    
    // Teacher notifications - about their classes
    { id:id('ntf',3), userId:id('tch',1), title:'Low attendance alert', message:'CS201 attendance dropped below 80% this week.', type:'warning', read:false, link:'/attendance', createdAt:'2026-10-30T16:00:00.000Z', updatedAt:'2026-10-30T16:00:00.000Z' },
    { id:id('ntf',4), userId:id('tch',1), title:'Assignment submitted', message:'Abel Ayalew submitted Programming Assignment 1.', type:'info', read:false, link:'/assignments', createdAt:'2026-10-30T14:30:00.000Z', updatedAt:'2026-10-30T14:30:00.000Z' },
    
    // Student notifications - about exams, grades, fees
    { id:id('ntf',5), userId:id('stu',1), title:'Exam scheduled', message:'Introduction to Programming - Online Quiz is scheduled for Dec 10, 2026.', type:'info', read:false, link:'/exams', createdAt:'2026-10-29T11:00:00.000Z', updatedAt:'2026-10-29T11:00:00.000Z' },
    { id:id('ntf',6), userId:id('stu',1), title:'Payment reminder', message:'Your tuition fee payment of 15,000 ETB is due on Dec 20, 2026.', type:'warning', read:false, link:'/finance', createdAt:'2026-10-28T09:00:00.000Z', updatedAt:'2026-10-28T09:00:00.000Z' },
    
    // Parent notifications - about their child
    { id:id('ntf',7), userId:id('par',1), title:'Low attendance alert', message:'Your child Liya Tadesse attendance in CS201 dropped below 80% this week.', type:'warning', read:false, link:'/parent', createdAt:'2026-10-27T16:00:00.000Z', updatedAt:'2026-10-27T16:00:00.000Z' },
    
    // Academic Dean notifications - about academic matters
    { id:id('ntf',8), userId:id('adm',2), title:'Department report ready', message:'Computer Science department quarterly report is ready for review.', type:'info', read:false, link:'/departments', createdAt:'2026-10-26T10:00:00.000Z', updatedAt:'2026-10-26T10:00:00.000Z' },
    
    // Department Head notifications - about their department
    { id:id('ntf',9), userId:id('adm',7), title:'Course enrollment update', message:'CS101 enrollment reached 90% capacity.', type:'info', read:false, link:'/courses', createdAt:'2026-10-25T13:00:00.000Z', updatedAt:'2026-10-25T13:00:00.000Z' },
    
    // Logistics Manager notifications - about resources
    { id:id('ntf',10), userId:id('adm',8), title:'Classroom maintenance', message:'Lab-301 scheduled for maintenance on Dec 15, 2026.', type:'warning', read:false, link:'/classrooms', createdAt:'2026-10-24T08:00:00.000Z', updatedAt:'2026-10-24T08:00:00.000Z' },
    
    // Librarian notifications - about library
    { id:id('ntf',11), userId:id('adm',9), title:'Book overdue', message:'Student Abel Ayalew has 2 overdue books.', type:'warning', read:false, link:'/library', createdAt:'2026-10-23T15:00:00.000Z', updatedAt:'2026-10-23T15:00:00.000Z' },
    
    // Super Admin notifications - critical system alerts
    { id:id('ntf',12), userId:id('adm',1), title:'System backup completed', message:'Daily backup completed successfully at 2:00 AM.', type:'success', read:true, link:'/settings', createdAt:'2026-10-22T02:00:00.000Z', updatedAt:'2026-10-22T02:00:00.000Z' },
  ]

  return { tenants, students, teachers, admins, staff: [], departments, programs, courses, enrollments, attendance, examinations, grades, timetables, classrooms, fees, payments, announcements, notifications, books, borrowRecords, admissions, studentDocuments, transfers, staffQualifications, staffAttendance, parents, messages: [], messageThreads: [], vehicles: [], drivers: [], transportRoutes: [], transportSchedules: [], transportAssignments: [], materials: [], assignments: [], submissions: [], onlineClasses: [], discounts, invoices, installmentPlans: [], questions: [], examSubmissions: [], settings }
}
