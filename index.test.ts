import { Weakness} from "./index"
import { expect, test } from "vitest"

interface O {
  x: number
}

async function gc() {
  await new Promise<void>(resolve => {
    setTimeout(() => {
      global.gc()
      resolve()
    })
  })
}

function gcWeakness(k:object) {
  const w = new Weakness<O>()
  const o = {x:1}
  w.add(k, o)
  return w
}

test("keeper garbage collected", async () => {
  let k:object|undefined = {}
  const w = gcWeakness(k)
  k = undefined
  await gc()
  expect([...w]).toStrictEqual([])
})

test("keeper NOT garbage collected", async () => {
  const k = {}
  const w = gcWeakness(k)
  await gc()
  expect([...w]).toStrictEqual([{x:1}])
})

test("add/delete", () => {
  const w = new Weakness<O>()
  const k = {}
  const o = {x:1}
  const handle = w.add(k, o)
  expect(handle).toStrictEqual(1)
  expect([...w]).toStrictEqual([o])
  w.delete(-5)
  expect([...w]).toStrictEqual([o])
  w.delete(handle)
  expect([...w]).toStrictEqual([])
})

test("add identical element", () => {
  const w = new Weakness<O>()
  const k = {}
  const o = {x:1}
  const handle1 = w.add(k, o)
  expect(handle1).toStrictEqual(1)
  expect([...w]).toStrictEqual([o])
  const handle2 = w.add(k, o)
  expect(handle2).toStrictEqual(2)
  expect([...w]).toStrictEqual([o, o])
  w.delete(handle1)
  expect([...w]).toStrictEqual([o])
  w.delete(handle2)
  expect([...w]).toStrictEqual([])
})

test("many elements", async () => {
  let k:object[] = []
  const w = new Weakness<O>()
  for (let i = 0; i < 100; i++) {
    k.push({})
    w.add(k, {x:i})
  }
  let a = [...w]
  for (let i = 0; i < 100; i++) {
    expect(a[i].x).toStrictEqual(i)
  }
  k = k.slice(0, 50)
  await gc()
  a = [...w]
  for (let i = 0; i < 100; i++) {
    expect(a[i].x).toStrictEqual(i)
  }
})