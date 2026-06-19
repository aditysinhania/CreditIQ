"""
Verify a prediction hash against the on-chain record.

Usage:
  python scripts/verify.py <prediction_hash>
"""
import sys
import json
import os
from pathlib import Path
from web3 import Web3

GANACHE_URL   = os.getenv("GANACHE_URL", "http://127.0.0.1:8545")
CONTRACT_ADDR = os.getenv("CONTRACT_ADDRESS", "")
ABI_FILE      = Path(__file__).parent.parent / "artifacts" / "CreditScoreVerifier.json"


def main():
    if len(sys.argv) < 2:
        print("Usage: python verify.py <prediction_hash>")
        sys.exit(1)

    pred_hash = sys.argv[1]

    w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
    if not w3.is_connected():
        print("❌  Cannot connect to Ganache")
        sys.exit(1)

    if not ABI_FILE.exists():
        print("❌  ABI not found. Run deploy.py first.")
        sys.exit(1)

    artifact = json.loads(ABI_FILE.read_text())
    contract = w3.eth.contract(
        address=Web3.to_checksum_address(CONTRACT_ADDR),
        abi=artifact["abi"],
    )

    try:
        result = contract.functions.getPrediction(pred_hash).call()
        print("\n✅ On-chain record found:")
        print(f"   Hash        : {result[0]}")
        print(f"   Score       : {result[1]}")
        print(f"   Risk        : {result[2]}")
        print(f"   Timestamp   : {result[3]}")
        print(f"   Submitter   : {result[4]}")
    except Exception as e:
        print(f"❌  Not found or error: {e}")


if __name__ == "__main__":
    main()
