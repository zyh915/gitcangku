const Block = require('./Block');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class Blockchain{
    // 初始化一个新的区块链
    constructor() {
        this.difficulty = 3; // 难度值，控制哈希的生成难度
        this.chainFile = path.join(__dirname, 'chain.json'); // 持久化文件路径

        // 启动时尝试从本地文件加载之前保存的区块链（实现"关闭后再打开数据不丢"）
        if (fs.existsSync(this.chainFile)) {
            try {
                const saved = JSON.parse(fs.readFileSync(this.chainFile, 'utf8'));
                const blocks = saved.blockchain.map(
                    (b) => new Block(b.index, b.previousHash, b.timestamp, b.data, b.hash, b.nonce)
                );
                if (blocks.length > 0 && this.isValidChain(blocks)) {
                    this.blockchain = blocks; // 加载成功，恢复之前的链
                    return;
                }
            } catch (error) {
                // 文件损坏或格式不对时，回退到创世块重新开始
            }
        }
        this.blockchain = [Block.genesis]; // 初始化区块链中的第一个区块
    }

    // 将当前区块链保存到本地文件（持久化）
    save() {
        fs.writeFileSync(
            this.chainFile,
            JSON.stringify({ blockchain: this.blockchain, difficulty: this.difficulty }, null, 2),
            'utf8'
        );
    }

    // 获取区块链中的所有区块数组，[{0}, {1}, {2}, {3},.....]
    get() {
        return this.blockchain;
    }

    // 获取区块链中最新的区块（整条链的最末端）
    get latestBlock() {
        return this.blockchain[this.blockchain.length - 1];
    }

    // 验证哈希值是否满足难度要求的函数
    isValidHashDifficulty(hash) {
        for (var i = 0; i < hash.length; i++) {
            if (hash[i] !== '0') {
                break;
            }
        }
        return i >= this.difficulty;
    }

    //为一个区块对象计算哈希值
    calculateHashForBlock(block) {
        const {
            index,
            previousHash,
            timestamp,
            data,
            nonce
        } = block;
        return this.calculateHash(index, previousHash, timestamp, data, nonce);
    }

    //通用的计算哈希值函数的方法
    calculateHash(index, previousHash, timestamp, data, nonce) {
        return crypto.createHash('sha256').update(index + previousHash + timestamp + data + nonce).digest('hex');
    }

    //挖矿方法--创建新的区块并添加到区块链中
    mine(data) {
        const newBlock = this.generateNextBlock(data);
        try {
            this.addBlock(newBlock);
        } catch (error) {
            throw error;
        }
    }

    //生成下一个区块的方法---执行工作量证明（挖矿）
    generateNextBlock(data) {
        const nextIndex = this.latestBlock.index + 1;
        const previousHash = this.latestBlock.hash;
        let timestamp = new Date().getTime();
        let nonce = 0;
        let nextHash = this.calculateHash(nextIndex, previousHash, timestamp, data, nonce);
        while (!this.isValidHashDifficulty(nextHash)) {
            nonce = nonce + 1;
            timestamp = new Date().getTime();
            nextHash = this.calculateHash(nextIndex, previousHash, timestamp, data, nonce);
        }
        const nextBlock = new Block(
            nextIndex,
            previousHash,
            timestamp,
            data,
            nextHash,
            nonce
        );
        return nextBlock;
    }

    //添加区块到区块链的方法
    addBlock(newBlock) {
        if (this.isValidNextBlock(newBlock, this.latestBlock)) {
            this.blockchain.push(newBlock);
            this.save(); // 保存到本地文件
        } else {
            throw "Error: Invalid Block";
        }
    }

    //验证新区块是否是前一个区块的有效后继
    isValidNextBlock(nextBlock, previousBlock) {
        const nextBlockHash = this.calculateHashForBlock(nextBlock);
        if (previousBlock.index + 1 !== nextBlock.index) {
            return false;
        } else if (previousBlock.hash !== nextBlock.previousHash) {
            return false;
        } else if (nextBlockHash !== nextBlock.hash) {
            return false;
        } else if (!this.isValidHashDifficulty(nextBlockHash)) {
            return false;
        } else {
            return true;
        }
    }

    //验证整条区块链是否合法且有效
    isValidChain(chain) {
        if (JSON.stringify(chain[0]) !== JSON.stringify(Block.genesis)) {
            return false;
        }
        const tempChain = [chain[0]];
        for (let i = 1; i < chain.length; i++) {
            if (this.isValidNextBlock(chain[i], tempChain[i - 1])) {
                tempChain.push(chain[i]);
            } else {
                return false;
            }
        }
        return true;
    }

    //检查新链是否比当前链更长
    isChainLonger(chain) {
        return chain.length > this.blockchain.length;
    }

    //替换区块链的方法，---用于处理区块链分叉，保留最长的有效链
    replaceChain(newChain) {
        if (this.isValidChain(newChain) && this.isChainLonger(newChain)) {
            this.blockchain = JSON.parse(JSON.stringify(newChain));
            this.save(); // 保存到本地文件
        } else {
            throw "Error: Invalid Chain";
        }
    }
}

module.exports = Blockchain;