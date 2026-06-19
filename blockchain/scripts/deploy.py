"""
Deploy CreditScoreVerifier.sol to Ganache.

Prerequisites:
  pip install web3 py-solc-x
  Ganache running on http://localhost:8545

Usage:
  cd blockchain
  python scripts/deploy.py
"""
import json
import os
import sys
from pathlib import Path

# ── Try to install solc if missing ──────────────────────────────
try:
    from solcx import compile_standard, install_solc, get_installed_solc_versions
except ImportError:
    print("py-solc-x not installed. Run: pip install py-solc-x")
    sys.exit(1)

from web3 import Web3

# ── Config ────────────────────────────────────────────────────────
GANACHE_URL      = os.getenv("GANACHE_URL", "http://127.0.0.1:8545")
SOLC_VERSION     = "0.8.19"
CONTRACT_FILE    = Path(__file__).parent.parent / "contracts" / "CreditScoreVerifier.sol"
ARTIFACTS_DIR    = Path(__file__).parent.parent / "artifacts"
ARTIFACTS_DIR.mkdir(exist_ok=True)

ENV_FILE         = Path(__file__).parent.parent.parent / "backend" / ".env"


def ensure_solc():
    if SOLC_VERSION not in [str(v) for v in get_installed_solc_versions()]:
        print(f"Installing solc {SOLC_VERSION} …")
        install_solc(SOLC_VERSION)
    print(f"✅ solc {SOLC_VERSION} ready")


def compile_contract():
    source = CONTRACT_FILE.read_text()
    compiled = compile_standard(
        {
            "language": "Solidity",
            "sources": {"CreditScoreVerifier.sol": {"content": source}},
            "settings": {
                "outputSelection": {
                    "*": {"*": ["abi", "evm.bytecode", "evm.deployedBytecode"]}
                },
                "optimizer": {"enabled": True, "runs": 200},
            },
        },
        solc_version=SOLC_VERSION,
    )
    artifact = compiled["contracts"]["CreditScoreVerifier.sol"]["CreditScoreVerifier"]
    abi      = artifact["abi"]
    bytecode = artifact["evm"]["bytecode"]["object"]

    # Save ABI
    abi_path = ARTIFACTS_DIR / "CreditScoreVerifier.json"
    with open(abi_path, "w") as f:
        json.dump({"abi": abi, "bytecode": bytecode}, f, indent=2)
    print(f"✅ Contract compiled → {abi_path}")
    return abi, bytecode


def deploy(w3: Web3, abi: list, bytecode: str) -> str:
    deployer = w3.eth.accounts[0]
    print(f"   Deployer: {deployer}")
    print(f"   Balance:  {w3.from_wei(w3.eth.get_balance(deployer), 'ether')} ETH")

    contract = w3.eth.contract(abi=abi, bytecode=bytecode)
    tx_hash  = contract.constructor().transact({"from": deployer, "gas": 3_000_000})
    receipt  = w3.eth.wait_for_transaction_receipt(tx_hash)
    address  = receipt["contractAddress"]
    print(f"✅ Contract deployed at {address}  (block {receipt['blockNumber']})")
    return address


def update_env(address: str, private_key: str):
    """Write CONTRACT_ADDRESS and DEPLOYER_PRIVATE_KEY into backend/.env"""
    lines = []
    if ENV_FILE.exists():
        lines = ENV_FILE.read_text().splitlines()

    new_lines = []
    keys_written = set()
    for line in lines:
        if line.startswith("CONTRACT_ADDRESS="):
            new_lines.append(f"CONTRACT_ADDRESS={address}")
            keys_written.add("CONTRACT_ADDRESS")
        elif line.startswith("DEPLOYER_PRIVATE_KEY="):
            new_lines.append(f"DEPLOYER_PRIVATE_KEY={private_key}")
            keys_written.add("DEPLOYER_PRIVATE_KEY")
        else:
            new_lines.append(line)

    if "CONTRACT_ADDRESS" not in keys_written:
        new_lines.append(f"CONTRACT_ADDRESS={address}")
    if "DEPLOYER_PRIVATE_KEY" not in keys_written:
        new_lines.append(f"DEPLOYER_PRIVATE_KEY={private_key}")

    ENV_FILE.write_text("\n".join(new_lines) + "\n")
    print(f"✅ Updated {ENV_FILE}")


def main():
    print("=" * 55)
    print("  CreditScoreVerifier — Deployment Script")
    print("=" * 55)

    # Connect
    w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
    if not w3.is_connected():
        print(f"❌  Cannot connect to Ganache at {GANACHE_URL}")
        print("    Start Ganache: npx ganache --port 8545")
        sys.exit(1)
    print(f"✅ Connected to {GANACHE_URL}  (chain {w3.eth.chain_id})")

    ensure_solc()
    abi, bytecode = compile_contract()
    address       = deploy(w3, abi, bytecode)

    # Grab first account private key from Ganache default mnemonic
    # In production, load from env; here we just report it
    private_key = os.getenv("DEPLOYER_PRIVATE_KEY", "<set-from-ganache-accounts>")
    update_env(address, private_key)

    print("\n📋 Summary")
    print(f"   Contract : {address}")
    print(f"   Network  : {GANACHE_URL}")
    print(f"   ABI      : blockchain/artifacts/CreditScoreVerifier.json")
    print("\n   Add to backend/.env:")
    print(f"   CONTRACT_ADDRESS={address}")


if __name__ == "__main__":
    main()
