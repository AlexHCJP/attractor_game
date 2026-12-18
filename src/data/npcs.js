const applicant = (id, name, color) => ({ id: 'applicant_' + id, name, color });

export const APPLICANTS = [
  applicant('red', 'Абитуриентка в куртке', 0xd94a4a),
  applicant('blue', 'Абитуриент в худи', 0x4fc3ff),
  applicant('green', 'Абитуриентка в очках', 0x7ad46a),
  applicant('tan', 'Абитуриент с анкетой', 0xffb23f),
  applicant('violet', 'Абитуриентка с сумкой', 0xb06cff),
];

export const TEACHERS = [
  { id: 'teacher_teal', name: 'Преподаватель', color: 0x446666 },
  { id: 'teacher_navy', name: 'Преподавательница', color: 0x444466 },
];

export const CLASSROOM_STUDENT = { id: 'classroom_student', name: 'Студент', color: 0xffb23f };
export const CLASSROOM_POSE = { idle: 0, hand: 1 };
