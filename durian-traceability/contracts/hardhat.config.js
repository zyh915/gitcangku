/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.26",
  networks: {
    hardhat: {
      host: "127.0.0.1",
      port: 8545,
      chainId: 31337
    }
  }
};
