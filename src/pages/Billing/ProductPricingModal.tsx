import { useQuery } from "@tanstack/react-query"
import { Card, Col, Modal, Row } from "antd"

import { BillingApiService } from "../../services"
import { PRODUCT_PRICING } from "./billing.constants.ts"

interface ProductPricingModalProps {
  open: boolean
  onClose: () => void
}

const ProductPricingModal = ({ open, onClose }: ProductPricingModalProps) => {
  const { data } = useQuery({
    queryKey: ["billing", "operation-prices", "current"],
    queryFn: BillingApiService.getCurrentOperationPrices,
    enabled: open,
  })

  const findCredits = (operationCode: string) =>
    data?.items.find((item) => item.operationCode === operationCode)?.effectiveCreditsCost ?? "—"

  return (
    <Modal
      title="Credit cost per case type"
      open={open}
      onOk={onClose}
      onCancel={onClose}
      okText="OK"
      cancelButtonProps={{ style: { display: "none" } }}
      width={760}
    >
      <div className="product-pricing-subtitle">
        See how many credits each case type consumes, so you can plan your monthly usage.
      </div>
      <Row gutter={[16, 16]} className="product-pricing-grid">
        {PRODUCT_PRICING.map((product) => (
          <Col xs={24} sm={8} key={product.name}>
            <Card className="product-pricing-card" size="small">
              <div className="product-pricing-name">{product.name}</div>
              <div className="product-pricing-credits">
                <span className="product-pricing-credits-value">{findCredits(product.operationCode)}</span>
                <span className="product-pricing-credits-label">credits</span>
              </div>
              <div className="product-pricing-description">{product.description}</div>
              <ul className="product-pricing-features">
                {product.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </Card>
          </Col>
        ))}
      </Row>
    </Modal>
  )
}

export default ProductPricingModal
