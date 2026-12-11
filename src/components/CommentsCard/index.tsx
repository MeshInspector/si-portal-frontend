import { DeleteOutlined, SendOutlined } from "@ant-design/icons"
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { App as AntApp, Button, Card, Empty, Grid, Input, List, Popconfirm, Row, Spin, Tag, Typography } from "antd"
import cn from "classnames"
import type React from "react"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

import "./styles.css"
import { useNotifications } from "../../hooks/use-notifications.hook"
import { CmsApiService } from "../../services"
import type { Comment } from "../../types/comment"
import { formatDateTime } from "../../utils/format-value.util.ts"
import UserAvatar from "../UserAvatar"

const { Text, Title } = Typography
const { TextArea } = Input

interface CommentsPanelProps {
  caseCode: string
}

const PAGE_SIZE = 10
const NEWEST_FIRST_SORT = "createdAt,desc"
const USER_TAG_NAME = "user_tag"

const parseUserTags = (content: string) =>
  [...new Set(Array.from(content.matchAll(/@([\w.]+)/g), (match) => match[1]))].map((value) => ({
    name: USER_TAG_NAME,
    value,
    isHidden: false,
  }))

// dark enough for white initials in both themes
const AUTHOR_COLORS = ["#1d5fcc", "#8e3fb5", "#c2410c", "#0f766e", "#be185d"]

const CommentsPanel: React.FC<CommentsPanelProps> = ({ caseCode }) => {
  const [newComment, setNewComment] = useState("")
  const queryClient = useQueryClient()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()

  const {
    data: commentsData,
    isLoading: isCommentsLoading,
    error: commentsError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["case-comments", caseCode],
    queryFn: ({ pageParam }) =>
      CmsApiService.getCaseComments(caseCode, { page: pageParam, size: PAGE_SIZE, sort: NEWEST_FIRST_SORT }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => (lastPage.hasNext ? pages.length + 1 : undefined),
    enabled: !!caseCode,
  })

  const newestFirst = useMemo(() => commentsData?.pages.flatMap((page) => page.items) ?? [], [commentsData])
  const comments = useMemo(() => [...newestFirst].reverse(), [newestFirst])
  const totalCount = commentsData?.pages[0]?.totalCount ?? 0

  // assigned in load order so older pages never repaint authors already shown
  const authorColorsRef = useRef(new Map<string, string>())
  const authorColors = useMemo(() => {
    const colors = authorColorsRef.current
    for (const comment of newestFirst) {
      if (!colors.has(comment.createdByUid)) {
        colors.set(comment.createdByUid, AUTHOR_COLORS[colors.size % AUTHOR_COLORS.length])
      }
    }
    return colors
  }, [newestFirst])

  // keep distance from bottom so prepending older comments does not jump the list
  const listRef = useRef<HTMLDivElement>(null)
  const topSentinelRef = useRef<HTMLDivElement>(null)
  const distanceFromBottomRef = useRef(0)

  // hidden tab has zero height and browsers may drop its scroll offset
  const restoreListScroll = useCallback(() => {
    const list = listRef.current
    if (list && list.clientHeight > 0) {
      list.scrollTop = list.scrollHeight - list.clientHeight - distanceFromBottomRef.current
    }
  }, [])

  const handleListScroll = () => {
    const list = listRef.current
    if (list && list.clientHeight > 0) {
      distanceFromBottomRef.current = list.scrollHeight - list.scrollTop - list.clientHeight
    }
  }

  useLayoutEffect(() => {
    if (comments.length > 0) restoreListScroll()
  }, [comments, restoreListScroll])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const observer = new ResizeObserver(restoreListScroll)
    observer.observe(list)
    return () => observer.disconnect()
  }, [restoreListScroll])

  useEffect(() => {
    const sentinel = topSentinelRef.current
    if (!sentinel || !hasNextPage) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isListVisible = (listRef.current?.clientHeight ?? 0) > 0
        if (entry.isIntersecting && isListVisible && !isFetchingNextPage) fetchNextPage()
      },
      { root: listRef.current },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => CmsApiService.addCaseComment(caseCode, { content, tags: parseUserTags(content) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case-comments", caseCode] })
      queryClient.invalidateQueries({ queryKey: ["case-history", caseCode] })
      distanceFromBottomRef.current = 0
      setNewComment("")
      message.success("Comment added successfully")
    },
    onError: (error) => {
      notification.error(error, "Failed to add comment")
    },
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (commentUid: string) => CmsApiService.deleteCaseComment(caseCode, commentUid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case-comments", caseCode] })
      queryClient.invalidateQueries({ queryKey: ["case-history", caseCode] })
      message.success("Comment deleted successfully")
    },
    onError: (error) => {
      notification.error(error, "Failed to delete comment")
    },
  })

  const handleAddComment = () => {
    addCommentMutation.mutate(newComment.trim())
  }

  const handleCommentPressEnter = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.shiftKey) return
    e.preventDefault()
    if (newComment.trim().length > 0 && !addCommentMutation.isPending) handleAddComment()
  }

  const handleDeleteComment = (commentUid: string) => {
    deleteCommentMutation.mutate(commentUid)
  }

  return (
    <>
      <Card
        title={
          <Row justify="start" align="middle">
            <Title level={3} className="page-card-title">
              Comments ({totalCount})
            </Title>
          </Row>
        }
        classNames={{
          root: "comments-panel page-card",
          body: "page-card-body",
        }}
      >
        <div className="comments-container">
          <div
            ref={listRef}
            onScroll={handleListScroll}
            className={cn("comments-list", { "comments-list-empty": !totalCount })}
          >
            {isCommentsLoading ? (
              <div className="comments-loading">Loading comments...</div>
            ) : commentsError ? (
              <div className="comments-error">Failed to load comments</div>
            ) : (
              <>
                {hasNextPage && (
                  <div ref={topSentinelRef} className="comments-load-more">
                    {isFetchingNextPage && <Spin size="small" />}
                  </div>
                )}
                <List
                  dataSource={comments}
                  locale={{ emptyText: <Empty description="No comments yet" /> }}
                  renderItem={(comment: Comment) => (
                    <List.Item
                      className="comment-item"
                      actions={[
                        <Popconfirm
                          key="delete"
                          title="Delete comment"
                          description="Are you sure you want to delete this comment?"
                          onConfirm={() => handleDeleteComment(comment.uid)}
                          okText="Yes"
                          cancelText="No"
                          okButtonProps={{ danger: true }}
                        >
                          <Button
                            type={isMobile ? "default" : "text"}
                            size={isMobile ? "large" : "small"}
                            icon={<DeleteOutlined />}
                            danger
                            aria-label="Delete comment"
                          />
                        </Popconfirm>,
                      ]}
                    >
                      <UserAvatar
                        name={comment.createdByName}
                        size={32}
                        color={authorColors.get(comment.createdByUid)}
                      />
                      <div className="comment-content">
                        <div className="comment-header">
                          <Text strong className="comment-author" title={comment.createdByName}>
                            {comment.createdByName}
                          </Text>
                          <Text type="secondary" className="comment-date">
                            {formatDateTime(comment.createdAt)}
                          </Text>
                        </div>
                        <div className="comment-text">{comment.content}</div>

                        {comment.tags.length > 0 && (
                          <div className="comment-tags">
                            {comment.tags
                              .filter((tag) => !tag.isHidden)
                              .map((tag) => (
                                <Tag key={tag.uid} color="green">
                                  {tag.value ? `${tag.name}: ${tag.value}` : tag.name}
                                </Tag>
                              ))}
                          </div>
                        )}
                      </div>
                    </List.Item>
                  )}
                />
              </>
            )}
          </div>

          <div className="comment-input-container">
            <TextArea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onPressEnter={handleCommentPressEnter}
              placeholder="Write a comment..."
              autoSize={{ minRows: 1, maxRows: 6 }}
              className="comment-input"
            />
            <Button
              type="text"
              icon={<SendOutlined />}
              onClick={handleAddComment}
              disabled={newComment.trim().length === 0}
              loading={addCommentMutation.isPending}
              className="comment-send-button"
              aria-label="Send comment"
            />
          </div>
        </div>
      </Card>
    </>
  )
}

export default CommentsPanel
