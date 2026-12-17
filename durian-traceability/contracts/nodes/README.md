# FISCO BCOS 4 节点联盟链配置说明

四个业务方各运行一个节点，与老师"设计几个业务方就实现几个节点的联盟链"的要求严格对应。

| 节点目录  | 业务方   | P2P 端口 | RPC 端口 | 写入权限         |
| :---- | :---- | :----- | :----- | :----------- |
| node0 | 泰国供应商 | 30300  | 8545   | 创建批次、采摘/预冷轨迹 |
| node1 | 冷链物流  | 30301  | 8546   | 温度上报、物流仓储轨迹  |
| node2 | 检验检疫  | 30302  | 8547   | 检疫证明哈希       |
| node3 | 海关    | 30303  | 8548   | 报关单哈希、放行状态   |

## 一、用官方工具生成节点（推荐）

FISCO BCOS 3.x 使用 `fisco-bcos` + `generator` 建链，参考官方文档：
<https://fisco-bcos-documentation.readthedocs.io/zh-cn/latest/docs/installation.html>

简化步骤：

```bash
# 1. 下载并解压 fisco-bcos 与 generator
# 2. 生成 4 节点配置
bash generate_all.sh -p 4 -c 4 -g

# 3. 将生成的 node0..node3 拷贝覆盖本目录同名文件夹
# 4. 分别启动
cd node0 && bash start.sh && cd ..
cd node1 && bash start.sh && cd ..
cd node2 && bash start.sh && cd ..
cd node3 && bash start.sh && cd ..
```
