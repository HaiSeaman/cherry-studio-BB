import { describe, expect, it } from 'vitest'

import { alarmKey, computeDueAlarms, nextRingInfo } from '../services/schedule'
import type { HubAlarm } from '../types'

const alarm = (partial: Partial<HubAlarm>): HubAlarm => ({
  id: 1,
  h: 9,
  m: 0,
  s: 0,
  enabled: true,
  triggered: false,
  label: '',
  sound: 'default',
  ...partial
})

const at = (iso: string, h: number, m: number, s: number) =>
  new Date(`${iso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)

describe('computeDueAlarms', () => {
  it('进入 90 秒触发窗口即命中（89s 命中 / 91s 不命中）', () => {
    const a = alarm({ h: 9, m: 0, s: 0 })
    const hit = computeDueAlarms([a], at('2026-08-16', 9, 1, 29), '2026-08-15')
    expect(hit.toFire.map((x) => x.id)).toEqual([1])

    const miss = computeDueAlarms([a], at('2026-08-16', 9, 1, 31), '2026-08-15')
    expect(miss.toFire).toHaveLength(0)
  })

  it('默认窗口 90 秒；传入更大 windowSec（睡眠补响）时窗口外错过的闹钟可命中', () => {
    const a = alarm({ h: 9, m: 0, s: 0 })
    // 默认：超过 90 秒不命中
    expect(computeDueAlarms([a], at('2026-08-16', 9, 30, 0), '2026-08-16').toFire).toHaveLength(0)
    // 系统睡眠 30 分钟后唤醒：gap=1800s，睡眠期间到点的闹钟补响
    const catchUp = computeDueAlarms([a], at('2026-08-16', 9, 30, 0), '2026-08-16', 1800)
    expect(catchUp.toFire.map((x) => x.id)).toEqual([1])
    // 唤醒补响窗口外的更早闹钟（gap 之前）仍不命中
    const tooLate = computeDueAlarms([a], at('2026-08-16', 9, 31, 0), '2026-08-16', 1800)
    expect(tooLate.toFire).toHaveLength(0)
  })

  it('当前秒等于闹钟时刻命中；未来时刻不命中', () => {
    const a = alarm({ h: 8, m: 59, s: 59 })
    expect(computeDueAlarms([a], at('2026-08-16', 8, 59, 59), '2026-08-15').toFire).toHaveLength(1)
    expect(computeDueAlarms([a], at('2026-08-16', 8, 59, 58), '2026-08-15').toFire).toHaveLength(0)
  })

  it('日历闹钟（date 字段）仅在指定日期触发', () => {
    const a = alarm({ h: 9, m: 0, s: 0, date: '2026-08-20' })
    expect(computeDueAlarms([a], at('2026-08-16', 9, 0, 5), '2026-08-15').toFire).toHaveLength(0)
    expect(computeDueAlarms([a], at('2026-08-20', 9, 0, 5), '2026-08-19').toFire).toHaveLength(1)
  })

  it('disabled 跳过；lastTriggerKey 相同跳过（防同秒重复）', () => {
    expect(computeDueAlarms([alarm({ enabled: false })], at('2026-08-16', 9, 0, 0), '2026-08-15').toFire).toHaveLength(
      0
    )
    const fired = alarm({ lastTriggerKey: '2026-08-16-9-0-0' })
    expect(computeDueAlarms([fired], at('2026-08-16', 9, 0, 0), '2026-08-15').toFire).toHaveLength(0)
  })

  it('跨天返回 crossedDay（调用方负责清 triggered），未跨天为 false', () => {
    const r1 = computeDueAlarms([], at('2026-08-16', 0, 0, 5), '2026-08-15')
    expect(r1.crossedDay).toBe(true)
    const r2 = computeDueAlarms([], at('2026-08-16', 12, 0, 5), '2026-08-16')
    expect(r2.crossedDay).toBe(false)
    expect(r2.todayKey).toBe('2026-08-16')
  })

  it('命中的闹钟带 triggered=true 与 lastTriggerKey（返回副本不改原数组）', () => {
    const a = alarm({ id: 7, h: 10, m: 30, s: 0 })
    const r = computeDueAlarms([a], at('2026-08-16', 10, 30, 10), '2026-08-15')
    expect(r.toFire[0].triggered).toBe(true)
    expect(r.toFire[0].lastTriggerKey).toBe('2026-08-16-10-30-0-7')
    expect(a.triggered).toBe(false)
  })
})

describe('alarmKey', () => {
  it('格式 date-h-m-s（带 id 时附带 id 防止同时间闹钟冲突）', () => {
    expect(alarmKey('2026-08-16', 9, 5, 3)).toBe('2026-08-16-9-5-3')
    expect(alarmKey('2026-08-16', 9, 5, 3, 7)).toBe('2026-08-16-9-5-3-7')
  })
})

describe('nextRingInfo', () => {
  it('今天未到 → 差值秒数；今天已过且无 date → 按明天同一时刻计算', () => {
    const a = alarm({ h: 10, m: 0, s: 0 })
    expect(nextRingInfo(a, at('2026-08-16', 9, 59, 0))).toBe(60)
    expect(nextRingInfo(a, at('2026-08-16', 10, 0, 30))).toBe(24 * 3600 - 30)
  })

  it('disabled / date 已过去 → null；date 是当天未来时刻 → 按当日时刻差值', () => {
    expect(nextRingInfo(alarm({ enabled: false }), at('2026-08-16', 9, 0, 0))).toBeNull()
    expect(nextRingInfo(alarm({ date: '2026-08-10', h: 9 }), at('2026-08-16', 9, 0, 0))).toBeNull()
    expect(nextRingInfo(alarm({ date: '2026-08-16', h: 12 }), at('2026-08-16', 11, 0, 0))).toBe(3600)
  })

  it('date 是未来日期 → null（不能用今天的 nowSec 算倒计时误导"今天就响"）', () => {
    expect(nextRingInfo(alarm({ date: '2026-08-17', h: 9, m: 0 }), at('2026-08-16', 9, 0, 0))).toBeNull()
    expect(nextRingInfo(alarm({ date: '2026-09-01', h: 12, m: 0 }), at('2026-08-16', 11, 0, 0))).toBeNull()
  })

  it('日历闹钟当天已过到点 → null（单日闹钟明天不会响，不显示误导性"明天"倒计时）', () => {
    expect(nextRingInfo(alarm({ date: '2026-08-16', h: 9, m: 0 }), at('2026-08-16', 9, 0, 30))).toBeNull()
    expect(nextRingInfo(alarm({ date: '2026-08-16', h: 9, m: 0 }), at('2026-08-16', 10, 0, 0))).toBeNull()
  })

  it('同一 tick 内窗口同时命中多个到期闹钟（调度器排队逐个响的依据）', () => {
    const a1 = alarm({ id: 1, h: 7, m: 30, s: 0 })
    const a2 = alarm({ id: 2, h: 7, m: 31, s: 0 })
    const r = computeDueAlarms([a1, a2], at('2026-08-16', 7, 31, 30), '2026-08-15')
    expect(r.toFire.map((x) => x.id).sort()).toEqual([1, 2])
  })
})
