// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "fhevm/lib/TFHE.sol";
import "fhevm/config/ZamaFHEVMConfig.sol";

contract ConfidentialToken is SepoliaZamaFHEVMConfig {

    string public name = "ConfiLend Token";
    string public symbol = "CLT";
    uint8 public decimals = 6;

    mapping(address => euint64) private _balances;
    mapping(address => mapping(address => euint64)) private _allowances;

    address public owner;
    uint64 public totalSupply;

    event Transfer(address indexed from, address indexed to);
    event Approval(address indexed owner, address indexed spender);
    event Mint(address indexed to, uint64 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function mint(address to, uint64 amount) external onlyOwner {
        euint64 encAmount = TFHE.asEuint64(amount);
        _balances[to] = TFHE.add(_balances[to], encAmount);
        TFHE.allowThis(_balances[to]);
        TFHE.allow(_balances[to], to);
        totalSupply += amount;
        emit Mint(to, amount);
    }

    function transfer(address to, einput encryptedAmount, bytes calldata inputProof) external {
        euint64 amount = TFHE.asEuint64(encryptedAmount, inputProof);
        _transfer(msg.sender, to, amount);
    }

    function _transfer(address from, address to, euint64 amount) internal {
        ebool canTransfer = TFHE.le(amount, _balances[from]);
        euint64 actualAmount = TFHE.select(canTransfer, amount, TFHE.asEuint64(0));
        _balances[from] = TFHE.sub(_balances[from], actualAmount);
        _balances[to] = TFHE.add(_balances[to], actualAmount);
        TFHE.allowThis(_balances[from]);
        TFHE.allow(_balances[from], from);
        TFHE.allowThis(_balances[to]);
        TFHE.allow(_balances[to], to);
        emit Transfer(from, to);
    }

    function approve(address spender, einput encryptedAmount, bytes calldata inputProof) external {
        euint64 amount = TFHE.asEuint64(encryptedAmount, inputProof);
        _allowances[msg.sender][spender] = amount;
        TFHE.allowThis(_allowances[msg.sender][spender]);
        TFHE.allow(_allowances[msg.sender][spender], spender);
        emit Approval(msg.sender, spender);
    }

    function transferFrom(address from, address to, einput encryptedAmount, bytes calldata inputProof) external {
        euint64 amount = TFHE.asEuint64(encryptedAmount, inputProof);
        ebool hasAllowance = TFHE.le(amount, _allowances[from][msg.sender]);
        euint64 actualAmount = TFHE.select(hasAllowance, amount, TFHE.asEuint64(0));
        _allowances[from][msg.sender] = TFHE.sub(_allowances[from][msg.sender], actualAmount);
        TFHE.allowThis(_allowances[from][msg.sender]);
        _transfer(from, to, actualAmount);
    }

    function balanceOf(address account) external view returns (euint64) {
        return _balances[account];
    }

    function allowance(address _owner, address spender) external view returns (euint64) {
        return _allowances[_owner][spender];
    }
}
