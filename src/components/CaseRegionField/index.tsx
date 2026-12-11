import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { App as AntApp, Button, Select, Space, Typography } from "antd"
import type React from "react"
import { useEffect, useState } from "react"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { CmsApiService } from "../../services"
import type { AccountRegion } from "../../types/account.ts"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { CaseLockState } from "../../types/case.ts"

const { Text } = Typography

const LOCK_POLL_INTERVAL_MS = 3000

interface CaseRegionFieldProps {
  caseCode: string
  caseAccountUid?: string | null
  region?: string
  regions: AccountRegion[]
}

const CaseRegionField: React.FC<CaseRegionFieldProps> = ({ caseCode, caseAccountUid, region, regions }) => {
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()
  const { user, hasPermissions } = useUserPermissions()
  const queryClient = useQueryClient()
  const [isChanging, setIsChanging] = useState(false)
  const [targetRegion, setTargetRegion] = useState<string>()
  const [movingTo, setMovingTo] = useState<string>()
  const [movingSince, setMovingSince] = useState(0)
  const isMoving = !!movingTo

  const { data: lockState, dataUpdatedAt: lockStateUpdatedAt } = useQuery<CaseLockState>({
    queryKey: ["case-lock", caseCode],
    queryFn: () => CmsApiService.getCaseLock(caseCode),
    refetchInterval: isMoving ? LOCK_POLL_INTERVAL_MS : false,
  })

  const moveMutation = useMutation({
    mutationFn: (newRegion: string) => CmsApiService.moveCaseFiles(caseCode, newRegion),
    onSuccess: (newLockState, newRegion) => {
      queryClient.setQueryData(["case-lock", caseCode], newLockState)
      setMovingSince(Date.now())
      setMovingTo(newRegion)
    },
    onError: (error) => notification.error(error, "Failed to move case files"),
  })

  useEffect(() => {
    if (!movingTo || lockStateUpdatedAt <= movingSince || lockState?.isSyncing) return
    setMovingTo(undefined)
    setIsChanging(false)
    setTargetRegion(undefined)
    queryClient.invalidateQueries({ queryKey: ["case-history", caseCode] })
    CmsApiService.getCase(caseCode)
      .then((updatedCase) => {
        queryClient.setQueryData(["case", caseCode], updatedCase)
        const newRegion = updatedCase.tags?.find((tag) => tag.name === "region")?.value
        if (newRegion === movingTo) {
          message.success("Case files moved successfully")
        } else {
          message.error("Failed to move case files, see the case history")
        }
      })
      .catch((error) => notification.error(error, "Failed to load case"))
  }, [movingTo, movingSince, lockStateUpdatedAt, lockState?.isSyncing, caseCode, queryClient, message, notification])

  const regionName = regions.find((r) => r.region === region)?.name ?? region ?? "-"
  const canMove =
    hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN) && caseAccountUid === user.accountUid
  const isBusy = isMoving || moveMutation.isPending
  const isCaseBusy = !!lockState?.isLocked || !!lockState?.isSyncing

  return (
    <Space wrap>
      <Text>{regionName}</Text>
      {canMove && !isChanging && (
        <Button size="small" onClick={() => setIsChanging(true)} disabled={isCaseBusy}>
          Change
        </Button>
      )}
      {canMove && isChanging && (
        <>
          <Select
            size="small"
            style={{ minWidth: 180 }}
            placeholder="Select region"
            value={targetRegion}
            onChange={setTargetRegion}
            disabled={isBusy}
            options={regions.filter((r) => r.region !== region).map((r) => ({ label: r.name, value: r.region }))}
          />
          <Button
            type="primary"
            size="small"
            loading={isBusy}
            disabled={!targetRegion || isBusy || isCaseBusy}
            onClick={() => targetRegion && moveMutation.mutate(targetRegion)}
          >
            Move
          </Button>
          {!isBusy && (
            <Button size="small" onClick={() => setIsChanging(false)}>
              Cancel
            </Button>
          )}
        </>
      )}
    </Space>
  )
}

export default CaseRegionField
