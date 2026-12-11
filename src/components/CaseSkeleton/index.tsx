import { Card, Skeleton } from "antd"

import "./styles.css"

const CaseSkeleton = () => {
  return (
    <div className="case-skeleton-root">
      <Card
        className="case-skeleton-left"
        title={
          <div className="case-skeleton-title">
            <Skeleton.Input active />
          </div>
        }
        extra={<Skeleton.Button active size="small" />}
      >
        <Skeleton
          active
          paragraph={{
            rows: 14,
            width: ["40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%", "40%"],
          }}
          title={false}
        />
      </Card>
      <Card
        className="case-skeleton-right"
        title={
          <div className="case-skeleton-title">
            <Skeleton.Input active />
          </div>
        }
        extra={<Skeleton.Button active size="small" />}
      >
        <Skeleton active title={false} />
        <Skeleton active title={false} />
      </Card>
    </div>
  )
}

export default CaseSkeleton
