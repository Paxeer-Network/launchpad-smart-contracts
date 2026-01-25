# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 2.x.x   | :white_check_mark: |
| 1.x.x   | :x:                |

## Reporting a Vulnerability

**⚠️ DO NOT open public issues for security vulnerabilities.**

### Contact

Please report security vulnerabilities by emailing:

📧 **security@paxeer.app**

### What to Include

1. **Description**: Clear description of the vulnerability
2. **Impact**: Potential impact and severity assessment
3. **Reproduction**: Step-by-step instructions to reproduce
4. **Proof of Concept**: Code or transaction hashes if applicable
5. **Suggested Fix**: Any recommendations for remediation

### Response Timeline

| Stage | Timeline |
|-------|----------|
| Initial Response | 24-48 hours |
| Severity Assessment | 72 hours |
| Fix Development | 1-2 weeks (critical), 2-4 weeks (high) |
| Public Disclosure | After fix deployed |

### Bug Bounty Program

We offer rewards for responsible disclosure:

| Severity | Reward Range |
|----------|--------------|
| Critical | $10,000 - $50,000 |
| High | $5,000 - $10,000 |
| Medium | $1,000 - $5,000 |
| Low | $100 - $1,000 |

#### Severity Guidelines

**Critical**
- Direct theft of user funds
- Permanent freezing of funds
- Protocol insolvency

**High**
- Theft of unclaimed yield/fees
- Temporary freezing of funds
- Governance manipulation

**Medium**
- Griefing attacks
- Denial of service
- Economic exploits with limited impact

**Low**
- Gas inefficiencies
- Best practice violations
- Minor issues

### Scope

#### In Scope
- Smart contracts in `/contracts`
- Deployment scripts
- SDK vulnerabilities affecting on-chain security

#### Out of Scope
- Frontend applications
- Third-party dependencies (report upstream)
- Issues already known/reported
- Theoretical attacks without PoC

## Security Best Practices

### For Users

1. **Verify Contracts**: Always verify contract addresses
2. **Start Small**: Test with small amounts first
3. **Check Approvals**: Review token approvals before signing
4. **Use Hardware Wallets**: For significant amounts

### For Developers

1. **Never Commit Secrets**: Use environment variables
2. **Run Tests**: Ensure all tests pass before deployment
3. **Use Audited Libraries**: Prefer OpenZeppelin contracts
4. **Follow Checks-Effects-Interactions**: Pattern for reentrancy safety

## Audit History

| Date | Auditor | Scope | Report |
|------|---------|-------|--------|
| TBD | TBD | Full Protocol | [Link](#) |

## Security Measures

### Smart Contract Security

- ✅ ReentrancyGuard on all external calls
- ✅ SafeERC20 for token transfers
- ✅ Access control with Ownable
- ✅ Input validation on all functions
- ✅ Integer overflow protection (Solidity 0.8+)
- ✅ Slippage protection on trades

### Development Security

- ✅ Automated testing in CI
- ✅ Static analysis with Slither
- ✅ Gas optimization checks
- ✅ Dependency vulnerability scanning

### Operational Security

- ✅ Multi-sig for admin functions
- ✅ Timelock on critical changes
- ✅ Emergency pause functionality
- ✅ Rate limiting on sensitive operations

## Emergency Contacts

For urgent security matters:

- **Email**: security@paxeer.app
- **Discord**: Contact @security-team
- **Telegram**: @paxeer_security

## Acknowledgments

We thank the following researchers for responsible disclosure:

- *List will be updated as reports are received*

---

*This security policy is subject to change. Last updated: January 2025*
