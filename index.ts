interface ByN<V extends object> {
  v:WeakRef<V>
  k:WeakRef<object>
}

type IMap<T extends object> = Map<number,ByN<T>>

interface Held {
  i:WeakRef<IMap<any>>
  n:number
}

const reg = new FinalizationRegistry((held:Held) => {
  const i = held.i.deref()
  i?.delete(held.n)
})

export class Weakness<T extends object> {

  private n = 1
  private i:IMap<T> = new Map()
  private wi:WeakRef<IMap<T>>

  constructor() {
    this.wi = new WeakRef(this.i)
  }

  add(keeper:object, v:T) {
    const n = this.n++
    const weakV = new WeakRef(v)
    this.i.set(n, { v:weakV, k:new WeakRef(keeper) })
    retain(keeper, v)
    reg.register(v, { n:n, i:this.wi }, v)
    return n
  }

  delete(n:number):void {
    const byN = this.i.get(n)
    if (byN === undefined) return
    const v = byN.v.deref()
    /* v8 ignore next */
    if (v === undefined) return
    const k = byN.k.deref()
    if (k) release(k, v)
    this.i.delete(n)
    reg.unregister(v)
    return
  }

  *[Symbol.iterator]() {
    for (const x of this.i.values()) {
      const v = x.v.deref()
      if (v) yield v
    }
  }
}

const sym = Symbol("refs")

function keepFor(o:any) {
  let m = o[sym] as Map<object,number>
  if (m === undefined) {
    m = new Map()
    o[sym] = m
  }
  return m
}

function retain(keeper:object, child:object) {
  const m = keepFor(keeper)
  m.set(child, (m.get(child) ?? 0) + 1)
}

function release(keeper:object, child:object) {
  const m = keepFor(keeper)
  /* v8 ignore next */
  const n = (m.get(child) ?? 0) - 1
  if (n <= 0) m.delete(child)
  else m.set(child, n)
}