# 证据目录

本目录的文件全部由真实命令产生；日志中的工程绝对路径已替换为 `<repo>`，其余内容为原始输出：

| 文件 | 生成方式 |
| --- | --- |
| `test.log` | `npx vitest run`（重定向原始输出，末行 EXIT=0） |
| `typecheck.log` | `npx tsc --noEmit` |
| `build.log` | `npx vite build` |
| `verify-shots.log` | `node scripts/verify-shots.mjs`，解析 PNG 签名与 IHDR 尺寸 |
| `shot-manifest.json` | `node scripts/screenshot.mjs`，从运行中的页面 DOM 读取 |
| `ac-states.log` | 同上，字段 `AC编号｜状态项｜期望值｜实测值｜证据文件` |
| `shots/*.png` | Playwright + Chromium，1500×950 视口、2 倍像素密度、整页截图 |

## ac-states.log 字段

```text
AC1｜分栏「待核对」徽标数量｜9｜9｜docs/checks/shots/tab-pending-check.png
```

1. AC 编号（AC1 / AC2 / AC3 / AC4）
2. 状态项（被验证的具体点）
3. 期望值
4. 实测值（截图时从页面读到的真实值）
5. 证据文件（相对仓库根目录）

## 截图对应关系

| 截图 | 内容 |
| --- | --- |
| `shots/tab-pending-check.png` | 待核对 9 条；含 3 条他人领取置灰、1 条本人领取 |
| `shots/tab-pending-approve.png` | 待审批 5 条 |
| `shots/tab-approved.png` | 已通过 4 条 |
| `shots/tab-published.png` | 已发布 26 条，首页 20 条（分页） |
| `shots/tab-expired.png` | 已过期 3 条，显示「已过期 N 天」 |
| `shots/tab-failed.png` | 加工失败 4 条，失败步骤 + 重跑 |
| `shots/tab-discarded.png` | 已丢弃 6 条，中文丢弃原因 |
| `shots/claim-locked.png` | 领取锁细节（与待核对页同屏） |
| `shots/discard-reasons.png` | 已丢弃表格特写：中文原因标签清晰可读 |
