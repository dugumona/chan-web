# 战法池（pool）

App 里「战法同步 → 自动接收」每天来这里拿一次。**不走同步码**：打开 App 自己收，Android 还有系统闹钟每天到点叫醒收。

## 怎么传（任何人）

1. 在 App 里「①b 战法同步 → ① 导出」填别名，点「生成同步码」旁边的「复制 JSON」；
2. 把这段 JSON 存成 `pool/<你的别名>-<日期>.json`；
3. 在 `pool/index.json` 的 `packs` 里加一行：

```json
{ "file": "zhangsan-20261223.json", "from": "张三", "date": "2026-12-23", "st": 5, "sg": 8, "sig": "2026-12-23|5|8" }
```

`st` / `sg` 是战法数 / 记录数，`sig` 只要「这个包变了」就换一个值（App 靠 file+sig 判断要不要重拉）。

## App 侧怎么定源

战法页「自动接收」里把地址填成：

```
https://raw.githubusercontent.com/dugumona/chan-web/master/pool/index.json
```

（默认就是这个。想用 Pages / jsDelivr / 自己的服务器都行，只要是一个能直接拿到 JSON 的 https 地址。）

## 边界

- 池是**公开**的静态文件：只放代码 / 日期 / 买区 / 止损 / 目标 / 依据文本，**不要放持仓成本、股数、账户**；
- App 只追加合并：冲突保留本地、不覆盖你改过的战法、不动内置战法判据；
- 单包上限 2MB，index 最多 12 个包，超出的不收。

## 现在的池

| 包 | 来自 | 日期 | 战法 | 记录 |
|---|---|---|---|---|
| zhangsan-20261223.json | 张三 | 2026-12-23 | 5 | 8 |
| lisi-20261224.json | 李四 | 2026-12-24 | 3 | 11 |
| wangwu-20261225.json | 王五 | 2026-12-25 | 2 | 4 |

这三个包不是手写的：记录全部由 29 只 A 股真实日线（东财前复权）在 `tools/_v637_makepool.js` 里跑 `analyze → rvPlanFromBox → rvAdviseFromStruct` 得出，战法文本是人写的（那正是「别人加的战法」）。
