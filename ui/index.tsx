import { Launcher } from './dot'

export const inject = ['slots']
export function apply(ctx: any) {
  const name = 'sidebar.footer.action'
  ctx.slots.inject(name, () => ctx.slots.register({ name, id: 'codex-relay', order: 54 }, Launcher))
}
