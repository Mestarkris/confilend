// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "fhevm/lib/TFHE.sol";
import "fhevm/config/ZamaFHEVMConfig.sol";
import "./ConfidentialToken.sol";

contract ConfiLend is SepoliaZamaFHEVMConfig {

    struct Loan {
        euint64 principal;
        euint64 collateral;
        euint32 creditScore;
        uint256 startTime;
        bool active;
        address borrower;
    }

    ConfidentialToken public token;
    address public owner;
    uint256 public loanCount;

    mapping(uint256 => Loan) public loans;
    mapping(address => uint256[]) public borrowerLoans;
    mapping(address => euint32) private creditScores;

    event LoanCreated(uint256 indexed loanId, address indexed borrower);
    event LoanRepaid(uint256 indexed loanId, address indexed borrower);
    event CreditScoreUpdated(address indexed borrower);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    modifier loanExists(uint256 loanId) {
        require(loanId < loanCount, "Loan does not exist");
        _;
    }

    modifier onlyBorrower(uint256 loanId) {
        require(loans[loanId].borrower == msg.sender, "Not borrower");
        _;
    }

    constructor(address tokenAddress) {
        owner = msg.sender;
        token = ConfidentialToken(tokenAddress);
    }

    function setCreditScore(
        address borrower,
        einput encryptedScore,
        bytes calldata inputProof
    ) external onlyOwner {
        creditScores[borrower] = TFHE.asEuint32(encryptedScore, inputProof);
        TFHE.allowThis(creditScores[borrower]);
        TFHE.allow(creditScores[borrower], borrower);
        TFHE.allow(creditScores[borrower], owner);
        emit CreditScoreUpdated(borrower);
    }

    function requestLoan(
        einput encryptedAmount,
        bytes calldata amountProof,
        einput encryptedCollateral,
        bytes calldata collateralProof
    ) external returns (uint256) {
        euint64 amount = TFHE.asEuint64(encryptedAmount, amountProof);
        euint64 collateral = TFHE.asEuint64(encryptedCollateral, collateralProof);

        uint256 loanId = loanCount++;

        loans[loanId] = Loan({
            principal: amount,
            collateral: collateral,
            creditScore: creditScores[msg.sender],
            startTime: block.timestamp,
            active: true,
            borrower: msg.sender
        });

        TFHE.allowThis(loans[loanId].principal);
        TFHE.allow(loans[loanId].principal, msg.sender);
        TFHE.allow(loans[loanId].principal, owner);
        TFHE.allowThis(loans[loanId].collateral);
        TFHE.allow(loans[loanId].collateral, msg.sender);
        TFHE.allow(loans[loanId].collateral, owner);
        TFHE.allowThis(loans[loanId].creditScore);
        TFHE.allow(loans[loanId].creditScore, msg.sender);
        TFHE.allow(loans[loanId].creditScore, owner);

        borrowerLoans[msg.sender].push(loanId);
        emit LoanCreated(loanId, msg.sender);
        return loanId;
    }

    function repayLoan(
        uint256 loanId,
        einput encryptedAmount,
        bytes calldata inputProof
    ) external loanExists(loanId) onlyBorrower(loanId) {
        require(loans[loanId].active, "Loan not active");
        euint64 repayAmount = TFHE.asEuint64(encryptedAmount, inputProof);
        ebool sufficient = TFHE.ge(repayAmount, loans[loanId].principal);
        euint64 actualRepay = TFHE.select(sufficient, loans[loanId].principal, repayAmount);
        loans[loanId].principal = TFHE.sub(loans[loanId].principal, actualRepay);
        TFHE.allowThis(loans[loanId].principal);
        TFHE.allow(loans[loanId].principal, msg.sender);
        TFHE.allow(loans[loanId].principal, owner);
        loans[loanId].active = false;
        emit LoanRepaid(loanId, msg.sender);
    }

    function getBorrowerLoans(address borrower) external view returns (uint256[] memory) {
        return borrowerLoans[borrower];
    }

    function getLoanPrincipal(uint256 loanId) external view loanExists(loanId) returns (euint64) {
        return loans[loanId].principal;
    }

    function getCreditScore(address borrower) external view returns (euint32) {
        return creditScores[borrower];
    }

    function isLoanActive(uint256 loanId) external view loanExists(loanId) returns (bool) {
        return loans[loanId].active;
    }
}
