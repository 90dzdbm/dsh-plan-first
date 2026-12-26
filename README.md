# dsh-plan-first · 三思而后行

> 包名是 `dsh-plan-first`。最初的名字 `dsh-think-twice` 在 npm 上已被他人占用（另一个同名插件，作者 ssohooting），因此改名；插件在 DSH 插件页里显示的中文标题仍是「三思而后行」。

给 DSH 装上一套「先问、再规划、得到许可再动手」的工作流：复杂任务先用 DSH 自带的提问卡片澄清需求，再提交实现方案，等用户明确说「开工」之后才开始改文件，并全程用中文思考。

Host-only 插件：只往系统提示词里加一段文本，不注册工具、不带客户端界面、没有构建步骤。

## 兼容性

| 项目 | 要求 |
| --- | --- |
| DSH | `>= 0.2.0`（使用 `ctx.systemPrompt.section()`，0.2.0 起签名一致；0.2.x / 0.3.x 均适用） |
| Node.js | 由 DSH 自带运行时提供 |
| 依赖 | 无 |

DSH 若没有提供 `systemPrompt` 服务，插件保持未激活并记录一条警告，不会影响 profile 启动。

## 安装

本地包目录安装：

```powershell
dsh plugin --profile desktop add link:D:\DeepSeek\dsh-plan-first
```

从 npm 安装（`dsh-plan-first@0.1.0` 已发布）：

```powershell
dsh plugin --profile desktop add dsh-plan-first
```

或在 DSH 的插件页里安装本目录（bundle 的 `dsh.bundle.patch` 会自动插入插件行）。安装后重启 DSH / 新建会话即可生效——系统提示词在每次请求时组装，已有会话也会在下一轮带上这段内容。

卸载：在插件页禁用或移除 `三思而后行`（`dsh-plan-first`）。

## 它会做什么

1. **判断复杂度**：闲聊、单点事实问答、用户已讲清目标和验收标准的小改动——直接做，不走流程。
2. **提问澄清**：用 `ask_user_question`（提问卡片）一次最多问 3 个会改变方案的问题，每题给 2–4 个带取舍说明的候选；用户说「不要提问、直接做」时遵从用户。
3. **提交方案**：目标与验收标准、分阶段步骤、涉及的文件/命令/依赖、风险与备选、预计产出。
4. **等开工指令**：用户说「开工 / 开始 / 可以 / 就按这个来 / go ahead」之前只做只读调研。
5. **中文思考**：推理、提问、方案、说明一律中文（代码与标识符除外）。

流程只约束与用户的直接对话；被委派执行具体子任务的 subagent 直接执行，不向用户提问。

## 配置（可选）

`cordis.patch.yml` 里插件行的 `config` 支持三个键，全部可省略：

```yaml
- insert:
    - id: dsh-plan-first
      name: dsh-plan-first
      config:
        enabled: true        # false 临时关掉工作流，不必卸载
        order: 700           # 提示词段落排序；默认在 PLAN_POLICY(500)/TEAM_POLICY(600) 之后
        text: "自定义提示词"   # 整体替换内置中文提示词（按字面插入，不做 {{变量}} 插值）
```

值不合法时会回退到默认值并记录一条警告，不会让 profile 加载失败。

## 目录

```
dsh-plan-first/
  index.js            # apply()：注册一段系统提示词 section
  cordis.patch.yml    # bundle patch：插入插件行
  locale/{zh,en}.json # 插件页标题、简介与详情页路径
  icon.svg            # 插件图标
  docs/DETAIL*.md     # 插件详情页
  test/               # node --test 单元测试
```

## 开发

```powershell
node --check index.js
node --test "test/*.test.mjs"
```

测试用假的 `ctx.systemPrompt` 记录注册内容，覆盖默认文本、配置覆盖、非法配置回退、缺失服务与注册失败五种情况。

## 发布

```powershell
npm version patch
git push --follow-tags
```

推送 `v*` 标签后 `.github/workflows/publish.yml` 会用 **npm Trusted Publishing（OIDC）** 发布，不需要长期 token。首次使用前需要在 npm 该包的 Settings → Trusted Publisher 里登记：owner `90dzdbm`、repository `dsh-plan-first`、workflow `publish.yml`。

0.1.0 的首发用的是带 *Bypass 2FA* 的 granular token（npm 会从 2027-02-28 起停止用这类 token 直接发布，所以后续版本走 OIDC 更稳）。

## License

MIT
