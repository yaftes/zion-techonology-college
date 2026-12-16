import { useAppStore } from '@/stores/app.store'

export async function getAIChatbotResponse(question: string, userRole: string): Promise<string> {
  const store = useAppStore.getState()
  const lowerQuestion = question.toLowerCase()

  if (lowerQuestion.includes('abebe') || lowerQuestion.includes('student') && (lowerQuestion.includes('performance') || lowerQuestion.includes('grade') || lowerQuestion.includes('progress'))) {
    return handleStudentPerformanceQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('attendance')) {
    return handleAttendanceQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('revenue') || lowerQuestion.includes('payment') || lowerQuestion.includes('financial') || lowerQuestion.includes('money') || lowerQuestion.includes('income')) {
    return handleFinancialQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('enroll') || lowerQuestion.includes('how many student')) {
    return handleEnrollmentQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('course') && (lowerQuestion.includes('popular') || lowerQuestion.includes('highest') || lowerQuestion.includes('most'))) {
    return handleCourseQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('teacher')) {
    return handleTeacherQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('exam') || lowerQuestion.includes('test') || lowerQuestion.includes('grade average')) {
    return handleExamQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('department')) {
    return handleDepartmentQuery(lowerQuestion, store)
  }

  if (lowerQuestion.includes('statistics') || lowerQuestion.includes('overview') || lowerQuestion.includes('summary')) {
    return handleGeneralStatistics(store)
  }

  if (lowerQuestion.includes('library') || lowerQuestion.includes('book')) {
    return handleLibraryQuery(lowerQuestion, store)
  }

  return `I'd be happy to help you with that! I can answer questions about student performance, financial data, enrollment statistics, course information, teacher details, exam results, department overviews, and library information.

Could you ask me something more specific? For example, you might ask "How is a particular student performing?" or "What's our total revenue?" or "How many students are enrolled?" or "How many books are in the library?" I'm here to help with any school-related information you need.`
}

function handleStudentPerformanceQuery(question: string, store: any): string {
  const { students, grades, attendance, courses } = store

  if (question.includes('abebe') || question.includes('kebede')) {
    const student = students.find((s: any) => 
      s.firstName.toLowerCase().includes('abebe') || 
      s.lastName.toLowerCase().includes('kebede')
    )

    if (student) {
      const studentGrades = grades.filter((g: any) => g.studentId === student.id)
      const studentAttendance = attendance.filter((a: any) => a.studentId === student.id)
      
      const avgGrade = studentGrades.length > 0
        ? (studentGrades.reduce((sum: number, g: any) => sum + (g.marks || 0), 0) / studentGrades.length).toFixed(1)
        : 'N/A'
      
      const attendanceRate = studentAttendance.length > 0
        ? ((studentAttendance.filter((a: any) => a.status === 'Present').length / studentAttendance.length) * 100).toFixed(1)
        : 'N/A'

      const coursesEnrolled = grades.filter((g: any) => g.studentId === student.id)
        .map((g: any) => {
          const course = courses.find((c: any) => c.id === g.courseId)
          return course ? `${course.name} (${g.grade || 'Pending'})` : 'Unknown'
        })

      const statusText = attendanceRate !== 'N/A' && parseFloat(attendanceRate) >= 75 ? 'in good standing' : 'needs improvement'
      const recommendation = parseFloat(avgGrade) >= 70 
        ? 'The student is performing well and should keep up the good work!' 
        : 'I would recommend providing additional support or tutoring to help improve their grades.'

      return `Let me tell you about ${student.firstName} ${student.lastName}'s performance. Their student ID is ${student.studentId} and they're enrolled in the ${student.programId} program.

Academically, they have an average grade of ${avgGrade}% with an attendance rate of ${attendanceRate}%. Currently, they are ${statusText}.

They're taking ${coursesEnrolled.length} courses: ${coursesEnrolled.length > 0 ? coursesEnrolled.join(', ') : 'No courses found in the records'}.

${recommendation}`
    }
  }

  const avgGrade = grades.length > 0
    ? (grades.reduce((sum: number, g: any) => sum + (g.marks || 0), 0) / grades.length).toFixed(1)
    : 'N/A'

  return `Looking at our overall student performance, we have ${students.length} students with an average grade of ${avgGrade}%. There are ${grades.length} grade records in the system. If you'd like information about a specific student, just let me know their name!`
}

function handleAttendanceQuery(question: string, store: any): string {
  const { attendance, students } = store

  if (question.includes('low') || question.includes('poor')) {
    const studentAttendance = students.map((s: any) => {
      const records = attendance.filter((a: any) => a.studentId === s.id)
      const rate = records.length > 0
        ? (records.filter((a: any) => a.status === 'Present').length / records.length) * 100
        : 100
      return { student: s, rate }
    }).filter((sa: any) => sa.rate < 75)

    if (studentAttendance.length === 0) {
      return 'Good news! All students have good attendance rates above 75%. Everyone is showing up consistently to their classes.'
    }

    const studentList = studentAttendance.map((sa: any, i: number) => 
      `${sa.student.firstName} ${sa.student.lastName} with ${sa.rate.toFixed(1)}% attendance`
    ).join(', ')

    return `I found ${studentAttendance.length} students with attendance below 75%: ${studentList}. I'd recommend contacting these students and their parents to discuss improving their attendance.`
  }

  const totalRecords = attendance.length
  const presentRecords = attendance.filter((a: any) => a.status === 'Present').length
  const absentCount = attendance.filter((a: any) => a.status === 'Absent').length
  const lateCount = attendance.filter((a: any) => a.status === 'Late').length
  const attendanceRate = totalRecords > 0 ? ((presentRecords / totalRecords) * 100).toFixed(1) : '0'

  const assessment = parseFloat(attendanceRate) >= 85 
    ? 'This is excellent and shows strong student engagement!' 
    : parseFloat(attendanceRate) >= 75 
    ? 'This is good, though there\'s room for improvement.' 
    : 'This needs immediate attention to identify and address the underlying issues.'

  return `Looking at our attendance data, we have an overall attendance rate of ${attendanceRate}% across ${totalRecords} records. Out of these, ${presentRecords} students were present, ${absentCount} were absent, and ${lateCount} arrived late. ${assessment}`
}

function handleFinancialQuery(question: string, store: any): string {
  const { payments, invoices, students } = store

  const totalRevenue = payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
  
  if (!invoices || invoices.length === 0) {
    const thisMonth = new Date().getMonth()
    const thisYear = new Date().getFullYear()
    const monthlyPayments = payments.filter((p: any) => {
      const pDate = new Date(p.paymentDate)
      return pDate.getMonth() === thisMonth && pDate.getFullYear() === thisYear
    })
    const monthlyRevenue = monthlyPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
    
    return `Here's our financial overview: We've collected ${totalRevenue.toLocaleString()} ETB in total revenue, with ${monthlyRevenue.toLocaleString()} ETB coming in this month from ${payments.length} payments.

The school has ${students.length} students enrolled. The invoice system is not yet configured, but we're tracking ${payments.length} direct payments successfully.`
  }
  
  const totalOutstanding = invoices.reduce((sum: number, inv: any) => 
    sum + (inv.status !== 'Paid' ? (inv.netAmount - (inv.paidAmount || 0)) : 0), 0
  )
  const totalExpected = invoices.reduce((sum: number, inv: any) => sum + inv.netAmount, 0)
  const collectionRate = totalExpected > 0 ? ((totalRevenue / totalExpected) * 100).toFixed(1) : '0'

  const thisMonth = new Date().getMonth()
  const thisYear = new Date().getFullYear()
  const monthlyPayments = payments.filter((p: any) => {
    const pDate = new Date(p.paymentDate)
    return pDate.getMonth() === thisMonth && pDate.getFullYear() === thisYear
  })
  const monthlyRevenue = monthlyPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)

  const paidCount = invoices.filter((i: any) => i.status === 'Paid').length
  const partialCount = invoices.filter((i: any) => i.status === 'Partial').length
  const unpaidCount = invoices.filter((i: any) => i.status === 'Unpaid').length

  const healthStatus = parseFloat(collectionRate) >= 80 
    ? 'The school has healthy cash flow.' 
    : 'I recommend following up on outstanding payments to improve cash flow.'

  return `Here's our financial overview: We've collected ${totalRevenue.toLocaleString()} ETB in total revenue, with ${monthlyRevenue.toLocaleString()} ETB coming in this month. Our collection rate is ${collectionRate}%.

Currently, there's ${totalOutstanding.toLocaleString()} ETB in outstanding fees from ${unpaidCount} unpaid invoices. Out of ${invoices.length} total invoices, ${paidCount} are fully paid, ${partialCount} are partially paid, and ${unpaidCount} remain unpaid.

${healthStatus}`
}

function handleEnrollmentQuery(question: string, store: any): string {
  const { students, enrollments, programs } = store

  const activeStudents = students.filter((s: any) => s.status === 'Active').length
  const inactiveStudents = students.filter((s: any) => s.status !== 'Active').length
  const enrollmentByProgram = programs.map((p: any) => ({
    program: p.name,
    count: students.filter((s: any) => s.programId === p.id).length
  })).sort((a: any, b: any) => b.count - a.count)

  const topPrograms = enrollmentByProgram.slice(0, 5)
    .map((ep: any) => `${ep.program} with ${ep.count} students`)
    .join(', ')

  const growthStatus = activeStudents > 100 ? 'strong enrollment numbers' : 'moderate enrollment levels'

  return `We currently have ${students.length} total students enrolled, with ${activeStudents} active and ${inactiveStudents} inactive. 

Looking at enrollment by program, our top programs are ${topPrograms}. We have ${enrollments.length} total course enrollments across all students.

Overall, we're seeing ${growthStatus} at the institution.`
}

function handleCourseQuery(question: string, store: any): string {
  const { courses, enrollments } = store

  const courseEnrollments = courses.map((c: any) => ({
    course: c,
    enrollments: enrollments.filter((e: any) => e.courseId === c.id).length
  })).sort((a: any, b: any) => b.enrollments - a.enrollments)

  const topCourses = courseEnrollments.slice(0, 5)
    .map((ce: any) => `${ce.course.name} (${ce.course.code}) with ${ce.enrollments} enrollments and ${ce.course.credits} credits`)
    .join(', ')

  const avgEnrollment = (enrollments.length / courses.length).toFixed(1)

  return `Let me tell you about our most popular courses. Leading the way are ${topCourses}.

Overall, we're offering ${courses.length} courses with ${enrollments.length} total enrollments, which works out to an average of ${avgEnrollment} students per course.`
}

function handleTeacherQuery(question: string, store: any): string {
  const { teachers, courses } = store

  const activeTeachers = teachers.filter((t: any) => t.status === 'Active').length
  const onLeave = teachers.filter((t: any) => t.status === 'On Leave').length
  const coursesPerTeacher = (courses.length / teachers.length).toFixed(1)

  const deptBreakdown = [...new Set(teachers.map((t: any) => t.departmentId))].slice(0, 5)
    .map((deptId: any) => {
      const count = teachers.filter((t: any) => t.departmentId === deptId).length
      return `Department ${deptId} has ${count} teachers`
    })
    .join(', ')

  return `We have ${teachers.length} teachers on staff, with ${activeTeachers} currently active and ${onLeave} on leave. They're collectively teaching ${courses.length} courses, which averages out to about ${coursesPerTeacher} courses per teacher.

Breaking this down by department: ${deptBreakdown}.`
}

function handleExamQuery(question: string, store: any): string {
  const { examinations, grades } = store

  const avgGrade = grades.length > 0
    ? (grades.reduce((sum: number, g: any) => sum + (g.marks || 0), 0) / grades.length).toFixed(1)
    : 'N/A'

  const passRate = grades.length > 0
    ? ((grades.filter((g: any) => (g.marks || 0) >= 50).length / grades.length) * 100).toFixed(1)
    : 'N/A'

  const excellentCount = grades.filter((g: any) => (g.marks || 0) >= 85).length
  const goodCount = grades.filter((g: any) => {
    const marks = g.marks || 0
    return marks >= 70 && marks < 85
  }).length
  const failCount = grades.filter((g: any) => (g.marks || 0) < 50).length

  const performance = parseFloat(passRate) >= 80 
    ? 'excellent overall performance' 
    : parseFloat(passRate) >= 60 
    ? 'satisfactory performance' 
    : 'performance that needs improvement'

  return `Looking at our examination data, we have ${examinations.length} examinations with ${grades.length} grade records. The average grade across all students is ${avgGrade}% with a pass rate of ${passRate}%.

Breaking this down further, ${excellentCount} students scored excellent grades of 85% or higher, ${goodCount} achieved good grades between 70-84%, and ${failCount} unfortunately scored below the passing threshold of 50%.

Overall, this shows ${performance}.`
}

function handleDepartmentQuery(question: string, store: any): string {
  const { departments, teachers, students } = store

  const deptDetails = departments.slice(0, 5)
    .map((d: any) => {
      const deptTeachers = teachers.filter((t: any) => t.departmentId === d.id).length
      const deptStudents = students.filter((s: any) => s.departmentId === d.id).length
      return `${d.name} (${d.code}) has ${deptTeachers} teachers and ${deptStudents} students, currently ${d.status}`
    })
    .join('. ')

  return `We have ${departments.length} departments across the institution. Here are the details: ${deptDetails}.`
}

function handleGeneralStatistics(store: any): string {
  const { students, teachers, courses, enrollments, payments } = store

  const totalRevenue = payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
  const avgPerStudent = (totalRevenue / students.length).toFixed(0)
  const studentTeacherRatio = (students.length / teachers.length).toFixed(1)
  const coursesPerTeacher = (courses.length / teachers.length).toFixed(1)
  const avgEnrollments = (enrollments.length / students.length).toFixed(1)

  const institutionStatus = students.length > 100 ? 'a thriving institution' : 'a growing institution'

  return `Let me give you a complete overview of our school. We have ${students.length} students and ${teachers.length} teachers, which gives us a student-to-teacher ratio of ${studentTeacherRatio} to 1. We're offering ${courses.length} courses with ${enrollments.length} total enrollments.

On the financial side, we've collected ${totalRevenue.toLocaleString()} ETB in total revenue, averaging ${avgPerStudent} ETB per student. Each teacher is handling about ${coursesPerTeacher} courses, and students are enrolling in an average of ${avgEnrollments} courses each.

Overall, these numbers indicate ${institutionStatus} with solid academic and financial performance.`
}


function handleLibraryQuery(question: string, store: any): string {
  const { books, borrowRecords } = store

  if (!books || books.length === 0) {
    return `The library system is currently being set up. No books have been added to the catalog yet. Please check with the librarian for more information.`
  }

  const totalBooks = books.length
  const borrowedCount = borrowRecords.filter((r: any) => r.status === 'Borrowed').length
  const availableCount = totalBooks - borrowedCount
  const overdueCount = borrowRecords.filter((r: any) => r.status === 'Overdue').length

  if (question.includes('available') || question.includes('can borrow')) {
    return `Our library currently has ${availableCount} books available for borrowing out of ${totalBooks} total books. ${borrowedCount} books are currently borrowed and ${overdueCount} are overdue.`
  }

  if (question.includes('overdue')) {
    if (overdueCount === 0) {
      return `Good news! There are currently no overdue books. All ${borrowedCount} borrowed books are within their return period.`
    }
    return `There are ${overdueCount} overdue books that need to be returned. Out of ${borrowRecords.length} total borrow records, ${borrowedCount} are currently borrowed.`
  }

  const booksByCategory = books.reduce((acc: any, book: any) => {
    acc[book.category] = (acc[book.category] || 0) + 1
    return acc
  }, {})

  const categories = Object.entries(booksByCategory)
    .sort((a: any, b: any) => b[1] - a[1])
    .slice(0, 5)
    .map((entry: any) => `${entry[0]} (${entry[1]} books)`)
    .join(', ')

  return `Our library has ${totalBooks} books in the collection. Currently, ${borrowedCount} books are borrowed and ${availableCount} are available for borrowing.

The main categories are: ${categories}.

${overdueCount > 0 ? `Please note: ${overdueCount} books are overdue and need to be returned.` : 'All borrowed books are within their return period.'}`
}
