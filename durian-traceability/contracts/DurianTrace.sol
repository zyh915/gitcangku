// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title DurianTrace
 * @notice 自贸港进口冷链榴莲溯源存证合约
 * @dev 四个业务方：泰国供应商 supplier / 冷链物流 logistics / 检验检疫 inspector / 海关 customs
 *      上链数据：产地采摘、冷链温控、物流仓储轨迹、报关与检疫单证哈希
 *      核心功能：温控越界自动标记断链并发事件告警
 */
contract DurianTrace {

    // ============ 角色定义 ============
    enum Role { SUPPLIER, LOGISTICS, INSPECTOR, CUSTOMS }

    address public admin;
    mapping(address => Role) public roles;
    mapping(address => bool) public registered;

    // 冷链阈值：金枕榴莲冻品建议 -18℃ 以下，允许区间 [-22, -16]，整数放大 100 倍存储
    int256 public tempLower = -2200;
    int256 public tempUpper = -1600;

    // ============ 数据结构 ============
    struct Batch {
        string batchId;          // 批次号
        string variety;          // 品种：泰国金枕榴莲
        string origin;           // 产地
        uint256 harvestTime;     // 采摘时间戳
        uint256 packTime;        // 预冷/打包时间戳
        address supplier;        // 供应商地址
        uint8 status;            // 0创建 1运输中 2到港 3已检疫 4已放行
        bool exists;
    }

    struct TempRecord {
        uint256 timestamp;       // 采集时间
        int256 temperature;      // 温度，放大 100 倍
        string location;         // 采集位置
        address reporter;        // 上报节点
        bool breach;             // 是否越界
    }

    struct CertRecord {
        string certType;         // CUSTOMS_DECLARATION / QUARANTINE
        string fileHash;         // 文件哈希（sha256）
        address issuer;          // 签发方节点
        uint256 timestamp;
    }

    struct TrackRecord {
        uint256 timestamp;
        string location;         // 位置
        string action;           // 动作描述
        address reporter;
    }

    // ============ 存储 ============
    mapping(string => Batch) public batches;
    mapping(string => TempRecord[]) private tempRecords;
    mapping(string => CertRecord[]) private certRecords;
    mapping(string => TrackRecord[]) private trackRecords;
    mapping(string => uint256) public breachCount;

    string[] public batchIds;

    // ============ 事件 ============
    event BatchCreated(string indexed batchId, address supplier, uint256 time);
    event TemperatureLogged(string indexed batchId, int256 temperature, bool breach, uint256 time);
    event TemperatureBreach(string indexed batchId, int256 temperature, int256 lower, int256 upper, uint256 time);
    event CertificateStored(string indexed batchId, string certType, string fileHash, uint256 time);
    event TrackLogged(string indexed batchId, string location, string action, uint256 time);
    event StatusUpdated(string indexed batchId, uint8 status, uint256 time);

    // ============ 权限 ============
    modifier onlyAdmin() {
        require(msg.sender == admin, "DurianTrace: admin only");
        _;
    }

    modifier onlyRole(Role role) {
        require(registered[msg.sender] && roles[msg.sender] == role, "DurianTrace: role mismatch");
        _;
    }

    modifier batchExists(string memory batchId) {
        require(batches[batchId].exists, "DurianTrace: batch not found");
        _;
    }

    // ============ 初始化 ============
    constructor(address supplier, address logistics, address inspector, address customs) {
        admin = msg.sender;
        _register(supplier, Role.SUPPLIER);
        _register(logistics, Role.LOGISTICS);
        _register(inspector, Role.INSPECTOR);
        _register(customs, Role.CUSTOMS);
    }

    function _register(address account, Role role) internal {
        registered[account] = true;
        roles[account] = role;
    }

    function setTempThreshold(int256 lower, int256 upper) external onlyAdmin {
        require(lower < upper, "DurianTrace: invalid threshold");
        tempLower = lower;
        tempUpper = upper;
    }

    // ============ 业务函数 ============

    /** 供应商创建批次 */
    function createBatch(
        string memory batchId,
        string memory variety,
        string memory origin,
        uint256 harvestTime,
        uint256 packTime
    ) external onlyRole(Role.SUPPLIER) {
        require(!batches[batchId].exists, "DurianTrace: batch exists");
        batches[batchId] = Batch({
            batchId: batchId,
            variety: variety,
            origin: origin,
            harvestTime: harvestTime,
            packTime: packTime,
            supplier: msg.sender,
            status: 0,
            exists: true
        });
        batchIds.push(batchId);
        emit BatchCreated(batchId, msg.sender, block.timestamp);
    }

    /** 冷链物流上报温度，越界自动标记断链并发事件 */
    function logTemperature(
        string memory batchId,
        int256 temperature,
        string memory location
    ) external onlyRole(Role.LOGISTICS) batchExists(batchId) {
        bool breach = (temperature < tempLower || temperature > tempUpper);
        tempRecords[batchId].push(TempRecord({
            timestamp: block.timestamp,
            temperature: temperature,
            location: location,
            reporter: msg.sender,
            breach: breach
        }));
        if (breach) {
            breachCount[batchId] += 1;
            emit TemperatureBreach(batchId, temperature, tempLower, tempUpper, block.timestamp);
        }
        emit TemperatureLogged(batchId, temperature, breach, block.timestamp);
    }

    /** 存储单证哈希：检验检疫证明 / 报关单 */
    function storeCertificate(
        string memory batchId,
        string memory certType,
        string memory fileHash
    ) external batchExists(batchId) {
        require(
            roles[msg.sender] == Role.INSPECTOR || roles[msg.sender] == Role.CUSTOMS,
            "DurianTrace: inspector or customs only"
        );
        certRecords[batchId].push(CertRecord({
            certType: certType,
            fileHash: fileHash,
            issuer: msg.sender,
            timestamp: block.timestamp
        }));
        emit CertificateStored(batchId, certType, fileHash, block.timestamp);
    }

    /** 物流/仓储轨迹上报 */
    function logTrack(
        string memory batchId,
        string memory location,
        string memory action
    ) external batchExists(batchId) {
        require(
            roles[msg.sender] == Role.LOGISTICS || roles[msg.sender] == Role.SUPPLIER,
            "DurianTrace: logistics or supplier only"
        );
        trackRecords[batchId].push(TrackRecord({
            timestamp: block.timestamp,
            location: location,
            action: action,
            reporter: msg.sender
        }));
        emit TrackLogged(batchId, location, action, block.timestamp);
    }

    /** 状态更新，仅海关可放行 */
    function updateStatus(string memory batchId, uint8 status) external batchExists(batchId) {
        require(status <= 4, "DurianTrace: invalid status");
        if (status == 4) {
            require(roles[msg.sender] == Role.CUSTOMS, "DurianTrace: customs only for release");
        }
        batches[batchId].status = status;
        emit StatusUpdated(batchId, status, block.timestamp);
    }

    // ============ 查询函数 ============

    function getBatch(string memory batchId) external view returns (Batch memory) {
        return batches[batchId];
    }

    function getAllBatchIds() external view returns (string[] memory) {
        return batchIds;
    }

    function getTempRecords(string memory batchId) external view returns (TempRecord[] memory) {
        return tempRecords[batchId];
    }

    function getCertRecords(string memory batchId) external view returns (CertRecord[] memory) {
        return certRecords[batchId];
    }

    function getTrackRecords(string memory batchId) external view returns (TrackRecord[] memory) {
        return trackRecords[batchId];
    }

    /** 一键取回批次的全部溯源数据 */
    function getFullTrace(string memory batchId) external view returns (
        Batch memory batch,
        TempRecord[] memory temps,
        CertRecord[] memory certs,
        TrackRecord[] memory tracks,
        uint256 breaches
    ) {
        return (
            batches[batchId],
            tempRecords[batchId],
            certRecords[batchId],
            trackRecords[batchId],
            breachCount[batchId]
        );
    }
}
