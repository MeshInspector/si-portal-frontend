import { Card, Col, Row, Typography } from "antd"
import type React from "react"

import "./styles.css"

const { Title } = Typography

interface CenteredCardProps {
  title?: React.ReactNode
  children: React.ReactNode
  className?: string
}

const CenteredCard: React.FC<CenteredCardProps> = ({ title, children, className }) => {
  return (
    <Card
      classNames={{
        root: `centered-card page-card ${className ?? ""}`,
        body: "page-card-body",
      }}
      title={
        title ? (
          <Row justify="start" align="middle">
            <Col flex="none" className="page-title-container">
              <Title level={3} className="page-title">
                {title}
              </Title>
            </Col>
          </Row>
        ) : undefined
      }
    >
      {children}
    </Card>
  )
}

export default CenteredCard
