# Update4 R6 自动化与质量记录

日期：2026-12-04；负责人 R6 ZIYE JIANG。工作基线为 test/r6-account-listing 的 81d63fc；开始时工作区干净。已 fetch 远程：目标分支 feat/campus-neighbour-app 为 8631da3，尚未包含 Update3 提交，未自动合并或重写历史。

## 本轮完成

- ChatTest 新增 2 项：20 字发送正常路径（服务端发送者、递增序号、通知接收人），互斥历史游标拒绝。
- TradingTest 新增 5 项（参数化展开）：可见/隐藏商品取消预约后的状态恢复与释放占用、空白原因拒绝、已确认参与者重复确认无副作用、换物首次确认保持双方占用。
- 新增退出账号后刷新仍未登录且 /api/v1/me 返回 401 的 Playwright 流程。
- 既有买卖 E2E 面交时间改为相对未来七天，避免固定 2027 日期过期导致失败。未改生产业务代码，未删除既有测试。
- docs/testing.md 增加最终策略，明确 46 条 P0 手工验收归 R5，自动化与 CI 证据归 R6；沿用已确认分工。

## 实际验证

| 检查 | 结果 |
| --- | --- |
| Maven 离线 test-compile | 通过 |
| 独立 JUnit，显式 Mockito agent | 72 通过、0 失败、0 跳过；本轮新增 7 项 |
| Vitest | 7 文件，28 项通过 |
| 前端 tsc / Vite build | 通过 |
| pnpm format:check / git diff --check | 通过 |
| Playwright --list | 2 文件共 7 项，可加载 |
| 新增 E2E 实际运行 | 阻塞：配置的后端 webServer 退出 1，未进入浏览器断言；本机 Docker 命令/应用不存在 |
| FlowsTest | 本轮未运行，不能用 Mock 单元替代 |

原始结果见 update4-evidence/unit-tests.txt、backend-compile.txt、e2e-startup.txt。单元执行使用先前准备的独立 JUnit 6.0.3 及本地 Maven 缓存 classpath；不是 Maven verify 通过。

## CI 证据与判断

已重新读取 https://github.com/JianYhan/Campus-Neighbour/actions/runs/45124614966 的 jobs：backend、frontend、browser 均 success。但该 run 对应 Update3 的 81d63fc，不覆盖本轮修改。当前工作流仍包含前端 test/build/format、后端 verify、Docker 及浏览器测试；未基于猜测更改 CI。

已确认：本地 E2E 服务器启动失败，Docker 未安装；这些不能证明 GitHub runner 同样失败。未确认：服务器退出的深层原因、最终 release 的 CI 稳定性。不能仅从 exit 1 推断业务缺陷或依赖 403。该说明为本地阶段状态；最终远程结果见下方。

## 仍需收尾

1. 将本轮改动提交并推送后，绑定新 SHA 记录 Backend/Frontend/E2E 的实际结果；失败读取日志，只修相关测试或明确环境问题。
2. 确认 Update3 PR 的集成安排、最终 release SHA；在目标版本执行真实数据库集成及 E2E。
3. R5 执行完整冒烟和 46 条 P0，提供实际 Pass/Fail/Blocked、缺陷及复测证据；当前不编造人工执行结果。
4. R7 提供可运行部署环境；性能、恢复演练、真实并发和手工视觉验收仍需对应证据。一次绿灯不等于持续稳定承诺。

当前状态：自动化补充与策略文档完成，本地验证完成；最终 release/本轮远程 CI 验证待完成。未自动 push、创建 PR 或 merge。

## 首次远程执行与修正

提交 2f11159 已推送；Actions https://github.com/JianYhan/Campus-Neighbour/actions/runs/47342131352：Backend/Frontend 通过，E2E 6 通过、1 失败。失败为新退出用例在刷新前断言资料入口立即消失超时；尚不能据此判定服务端会话失效失败。测试改为等待 logout POST 成功，再刷新验证页面和 /me 401，保留原本“刷新后失效”的目标，不修改业务逻辑。setup-java@v4 / Node20 action 弃用警告是非阻塞维护项。


## Final CI evidence (2026-12-04)

Test SHA: 3aa95a25654b89b41804823723617c9b29376bee.
Run: https://github.com/JianYhan/Campus-Neighbour/actions/runs/47342738182

Backend Maven verify: success. Frontend tests/build/format: success. Browser E2E: success, 7 passed (47.3s). These final results supersede the earlier pending remote-validation status. The first failing run and test-only fix remain documented above. Final release integration and R5 manual acceptance remain outstanding.

Existing open PR: https://github.com/JianYhan/Campus-Neighbour/pull/5 . Its observed base was main; the expected base is feat/campus-neighbour-app. No duplicate PR or automatic merge. This follow-up changes documentation only.
