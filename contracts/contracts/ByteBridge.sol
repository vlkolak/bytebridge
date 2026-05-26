// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract ByteBridge {
    struct BridgeLock { address sender; uint256 amount; uint256 targetChain; bool released; uint256 lockedAt; }
    BridgeLock[] public locks;
    address public relayer;
    constructor() { relayer = msg.sender; }
    function lockETH(uint256 targetChain) external payable returns (uint256) {
        require(msg.value > 0, "no ETH");
        locks.push(BridgeLock(msg.sender, msg.value, targetChain, false, block.timestamp));
        return locks.length - 1;
    }
    function release(uint256 id, address payable to) external {
        require(msg.sender == relayer, "not relayer");
        BridgeLock storage l = locks[id];
        require(!l.released, "released");
        l.released = true;
        to.transfer(l.amount);
    }
    function getLock(uint256 id) external view returns (BridgeLock memory) { return locks[id]; }
    function totalLocks() external view returns (uint256) { return locks.length; }
    function getMyLocks(address user) external view returns (uint256[] memory) {
        uint256 count;
        for (uint256 i = 0; i < locks.length; i++) if (locks[i].sender == user) count++;
        uint256[] memory ids = new uint256[](count);
        uint256 j;
        for (uint256 i = 0; i < locks.length; i++) if (locks[i].sender == user) ids[j++] = i;
        return ids;
    }
}