const STAFF = ["ADMIN", "EDU_LEAD", "ADMIN_LEAD", "DIRECTOR"];
const SURVEY_MANAGERS = ["ADMIN", "EDU_LEAD", "ADMIN_LEAD"];

export function isStaff(role) {
  return STAFF.includes(role);
}

export function canManageSurveys(role) {
  return SURVEY_MANAGERS.includes(role);
}

export function canManagePeople(role) {
  return role === "ADMIN";
}

export function canReviewAnalysis(role) {
  return SURVEY_MANAGERS.includes(role);
}

export function canViewReports(role) {
  return isStaff(role);
}

export function canManageIssueCategory(role, category) {
  if (role === "ADMIN") return true;
  if (role === "EDU_LEAD") return category === "EDUCATIONAL" || category === "OTHER";
  if (role === "ADMIN_LEAD") return category === "ADMINISTRATIVE" || category === "OTHER";
  return false;
}

export function canEditIssue(user, issue) {
  if (canManageIssueCategory(user.role, issue.category)) return true;
  return user.id === issue.ownerId && user.role !== "STUDENT" && user.role !== "DIRECTOR";
}

export const ROLE_LABELS = {
  ADMIN: "Administrator",
  EDU_LEAD: "Education lead",
  ADMIN_LEAD: "Admin lead",
  DIRECTOR: "Director",
  STUDENT: "Student"
};
