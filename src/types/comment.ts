export interface CommentTag {
  name: string
  value: string
  isHidden: boolean
  uid: string
}

export interface Comment {
  uid: string
  createdAt: string // ISO8601
  createdByUid: string
  createdByName: string
  content: string
  tags: CommentTag[]
}

export interface CommentList {
  items: Comment[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

export interface CommentInput {
  content: string
  tags?: Omit<CommentTag, "uid">[]
}
