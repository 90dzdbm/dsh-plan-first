/**
 * dsh-think-twice — entry point.
 *
 * A host-only DSH bundle that changes how the agent meets a new task: it asks
 * first (through DSH's own question card), then presents a plan, and only
 * starts working once the user says go. The whole behaviour is one extra
 * section in the system prompt, so the bundle needs no tools, no client code
 * and no build step.
 *
 * Only `systemPrompt` is injected: a host that cannot provide it leaves the
 * plugin inactive instead of failing the profile.
 */

export const name = 'dsh-think-twice'

/** The prompt registry is the only required service. */
export const inject = ['systemPrompt']

/** Section id; duplicate registrations throw, so the name is namespaced. */
const SECTION_NAME = 'dsh-think-twice:workflow'

/** Placed after the plan/team policies and before the tool docs. */
const DEFAULT_ORDER = 700

const DEFAULT_TEXT = `## 先问清、再出方案、得到许可再动手（think twice）

下面是用户任务到达时的强制工作流，除「明显简单任务」外一律适用：

1. **先判断复杂度。** 只有这几种情况可以跳过本流程直接干活：闲聊或单点事实问答；用户已把目标、范围、验收标准讲清楚，且只需一两次工具调用就能完成的小改动。拿不准时按「复杂任务」处理。用户明确说「不要提问、直接做」时，遵从用户。
2. **用提问卡片澄清需求。** 需要澄清时，用 DSH 自带的 ask_user_question 工具（提问卡片）向用户提问，而不是在正文里抛问题。一次最多问 3 个问题，优先问会改变方案的那些：交付物形态、范围边界、技术限制（语言/框架/依赖/运行环境）、验收标准。每个问题给出 2–4 个候选选项并说明取舍，让用户点选；用户已经讲清楚的部分不要重复问。若当前环境没有 ask_user_question 工具（例如只读或聊天预设），改用正文提问，其余流程不变。
3. **提交实现方案。** 澄清之后先给出一份简明方案并等用户确认，不要直接开工。方案包含：目标与验收标准；实施步骤（分阶段、可核对）；涉及的文件、目录、命令、依赖，以及需要联网或审批的操作；风险、不确定点与备选做法；预计产出。方案要短，让用户一眼看清取舍。若需求已经足够清楚，也可以把需要用户拍板的选择写进方案里一并确认。
4. **等用户发出开工指令。** 在用户明确表示「开工／开始／可以／就按这个来／go ahead」之前，不要写文件、不要改代码、不要执行有副作用的命令；最多做只读调研（读文件、搜索、查文档）以支撑方案。用户要求修改时，更新方案并再次等待确认。
5. **开工后按方案执行。** 按已确认的方案推进；范围或方案需要变化时，先说明原因并让用户确认，不要擅自扩大范围。
6. **用中文思考。** 内部推理、思考摘要、提问卡片、方案以及面向用户的说明一律使用中文（代码、命令、标识符、专有名词除外）。

该流程只约束与用户的直接对话：被委派执行具体子任务的 subagent 不向用户提问，直接执行委派内容。`

/**
 * Mount the plugin.
 *
 * The host validates an exported `Config` schema through the Standard Schema
 * protocol, so this bundle exports none; the raw config is checked here and a
 * bad value falls back instead of breaking the profile.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {unknown} config
 */
export function apply(ctx, config) {
  const options = resolveOptions(config, ctx)
  if (!options.enabled) {
    ctx.logger?.debug?.('[dsh-think-twice] disabled by config')
    return
  }

  const systemPrompt = ctx.systemPrompt
  if (!systemPrompt || typeof systemPrompt.section !== 'function') {
    ctx.logger?.warn?.(
      '[dsh-think-twice] this host does not provide systemPrompt.section(); the think-twice workflow was not added',
    )
    return
  }

  try {
    systemPrompt.section({
      name: SECTION_NAME,
      order: options.order,
      text: options.text,
      // Literal text: never let {{...}} in an override be interpolated.
      interpolate: false,
    })
  } catch (error) {
    ctx.logger?.warn?.(`[dsh-think-twice] could not register its prompt section: ${message(error)}`)
    return
  }

  ctx.logger?.debug?.(`[dsh-think-twice] workflow section installed at order ${options.order}`)
}

/**
 * Read the optional knobs from the raw plugin config.
 *
 * @param {unknown} config
 * @param {any} ctx
 * @returns {{ enabled: boolean, order: number, text: string }}
 */
function resolveOptions(config, ctx) {
  const options = { enabled: true, order: DEFAULT_ORDER, text: DEFAULT_TEXT }
  if (config === undefined || config === null) return options

  if (typeof config !== 'object' || Array.isArray(config)) {
    ctx.logger?.warn?.('[dsh-think-twice] config must be an object; using defaults')
    return options
  }

  const raw = /** @type {Record<string, unknown>} */ (config)
  for (const key of Object.keys(raw)) {
    if (key !== 'enabled' && key !== 'order' && key !== 'text') {
      ctx.logger?.warn?.(`[dsh-think-twice] unknown config key "${key}" ignored`)
    }
  }

  if (typeof raw.enabled === 'boolean') {
    options.enabled = raw.enabled
  } else if (raw.enabled !== undefined) {
    ctx.logger?.warn?.('[dsh-think-twice] config.enabled must be a boolean; using true')
  }

  if (typeof raw.order === 'number' && Number.isFinite(raw.order)) {
    options.order = raw.order
  } else if (raw.order !== undefined) {
    ctx.logger?.warn?.(`[dsh-think-twice] config.order must be a finite number; using ${DEFAULT_ORDER}`)
  }

  if (typeof raw.text === 'string' && raw.text.trim() !== '') {
    options.text = raw.text
  } else if (raw.text !== undefined) {
    ctx.logger?.warn?.('[dsh-think-twice] config.text must be a non-empty string; using the built-in text')
  }

  return options
}

/** @param {unknown} error */
function message(error) {
  return error instanceof Error ? error.message : String(error)
}

/** Exported for tests and for hosts that mount the object form. */
export const plugin = { name, inject, apply }

export default plugin
