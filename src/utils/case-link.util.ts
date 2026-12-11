import { type Case, type CaseLink, ECaseLinkType } from "../types/case.ts"

type WithLinkedCases = Pick<Case, "linkedCases">

const getLinks = (caseData: WithLinkedCases | undefined | null, linkType: ECaseLinkType): CaseLink[] =>
  (caseData?.linkedCases ?? []).filter((link) => link.linkType === linkType)

export const getRefinedCaseLink = (caseData: WithLinkedCases | undefined | null): CaseLink | null =>
  getLinks(caseData, ECaseLinkType.REFINED_CASE)[0] ?? null

/** Code of the original case this one refines, or null when the case is not a refinement. */
export const getRefinedCaseCode = (caseData: WithLinkedCases | undefined | null): string | null =>
  getRefinedCaseLink(caseData)?.caseCode ?? null

export const getRefinementLinks = (caseData: WithLinkedCases | undefined | null): CaseLink[] =>
  getLinks(caseData, ECaseLinkType.REFINEMENT)

export const isRefinementCase = (caseData: WithLinkedCases | undefined | null): boolean =>
  getRefinedCaseCode(caseData) !== null

export const buildRefinedCaseLink = (caseCode: string): CaseLink => ({
  linkType: ECaseLinkType.REFINED_CASE,
  caseCode,
})
