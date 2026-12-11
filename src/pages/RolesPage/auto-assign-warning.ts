export const getAutoAssignWarning = (toUsers: boolean, toGroups: boolean): string | null => {
  if (toUsers && toGroups) {
    return "The role will be assigned right away to every existing member and group of the organization, and later to every new one."
  }
  if (toUsers) {
    return "The role will be assigned right away to every existing member of the organization, and later to every new one."
  }
  if (toGroups) {
    return "The role will be assigned right away to every existing group of the organization, and later to every new one."
  }
  return null
}
