"""
Blockchain verification service.
Connects to Ganache (local) via Web3.py and stores prediction hashes on-chain.
Falls back to simulation mode when Ganache is unavailable.

Connection is lazy — avoids a multi-second cold-start timeout on Render free tier
when no RPC / contract is configured.
"""
from typing import Optional, Dict
from loguru import logger

from app.core.config import settings

# Contract ABI — matches CreditScoreVerifier.sol
CONTRACT_ABI = [
    {
        "inputs": [
            {"internalType": "string", "name": "_predictionHash", "type": "string"},
            {"internalType": "uint256", "name": "_score", "type": "uint256"},
            {"internalType": "string", "name": "_riskCategory", "type": "string"},
        ],
        "name": "storePrediction",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "_predictionHash", "type": "string"}],
        "name": "getPrediction",
        "outputs": [
            {"internalType": "string", "name": "predictionHash", "type": "string"},
            {"internalType": "uint256", "name": "score", "type": "uint256"},
            {"internalType": "string", "name": "riskCategory", "type": "string"},
            {"internalType": "uint256", "name": "timestamp", "type": "uint256"},
            {"internalType": "address", "name": "submitter", "type": "address"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "anonymous": False,
        "inputs": [
            {"indexed": True, "internalType": "string", "name": "predictionHash", "type": "string"},
            {"indexed": False, "internalType": "uint256", "name": "score", "type": "uint256"},
            {"indexed": False, "internalType": "address", "name": "submitter", "type": "address"},
        ],
        "name": "PredictionStored",
        "type": "event",
    },
]


class BlockchainService:
    """Manages Web3 connection and on-chain hash storage."""

    def __init__(self):
        self.w3 = None
        self.contract = None
        self.account = None
        self.simulation_mode = False
        self._init_attempted = False

    def _ensure_connected(self):
        if self._init_attempted:
            return
        self._init_attempted = True
        self._connect()

    def _connect(self):
        # Skip RPC probe entirely when no contract is configured (typical on Render)
        if not settings.CONTRACT_ADDRESS:
            logger.info("Blockchain simulation mode (CONTRACT_ADDRESS not set)")
            self.simulation_mode = True
            return

        try:
            from web3 import Web3
            self.w3 = Web3(Web3.HTTPProvider(settings.GANACHE_URL, request_kwargs={"timeout": 5}))
            if not self.w3.is_connected():
                raise ConnectionError("Ganache not reachable")

            if settings.DEPLOYER_PRIVATE_KEY:
                self.account = self.w3.eth.account.from_key(settings.DEPLOYER_PRIVATE_KEY)
            else:
                self.account = self.w3.eth.accounts[0]

            self.contract = self.w3.eth.contract(
                address=Web3.to_checksum_address(settings.CONTRACT_ADDRESS),
                abi=CONTRACT_ABI,
            )
            logger.info(f"Blockchain connected: {settings.GANACHE_URL}, account={self.account}")
        except Exception as e:
            logger.warning(f"Blockchain unavailable ({e}). Running in simulation mode.")
            self.simulation_mode = True

    def store_prediction(
        self, prediction_hash: str, score: int, risk_category: str
    ) -> Dict:
        """
        Store prediction hash on-chain.
        Returns tx_hash, block_number, and verified flag.
        """
        self._ensure_connected()
        if self.simulation_mode or not self.contract:
            return self._simulate(prediction_hash, score, risk_category)

        try:
            from web3 import Web3
            account_addr = (
                self.account.address
                if hasattr(self.account, "address")
                else self.account
            )
            nonce = self.w3.eth.get_transaction_count(account_addr)
            tx = self.contract.functions.storePrediction(
                prediction_hash, score, risk_category
            ).build_transaction({
                "from": account_addr,
                "nonce": nonce,
                "gas": 200000,
                "gasPrice": self.w3.eth.gas_price,
            })

            if settings.DEPLOYER_PRIVATE_KEY:
                signed = self.w3.eth.account.sign_transaction(tx, settings.DEPLOYER_PRIVATE_KEY)
                tx_hash = self.w3.eth.send_raw_transaction(signed.raw_transaction)
            else:
                tx_hash = self.w3.eth.send_transaction(tx)

            receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=30)
            return {
                "tx_hash": tx_hash.hex(),
                "block_number": receipt["blockNumber"],
                "verified": receipt["status"] == 1,
                "network": "Ganache (local)",
            }
        except Exception as e:
            logger.error(f"Blockchain TX failed: {e}")
            return self._simulate(prediction_hash, score, risk_category)

    def verify_prediction(self, prediction_hash: str) -> Optional[Dict]:
        """Retrieve a stored prediction from the chain."""
        self._ensure_connected()
        if self.simulation_mode or not self.contract:
            return None
        try:
            result = self.contract.functions.getPrediction(prediction_hash).call()
            return {
                "prediction_hash": result[0],
                "score": result[1],
                "risk_category": result[2],
                "timestamp": result[3],
                "submitter": result[4],
            }
        except Exception as e:
            logger.error(f"Verification failed: {e}")
            return None

    @staticmethod
    def _simulate(prediction_hash: str, score: int, risk_category: str) -> Dict:
        """Return a mock blockchain response when Ganache is unavailable."""
        import hashlib, time as t
        fake_tx = "0x" + hashlib.sha256(
            f"{prediction_hash}{score}{risk_category}{t.time()}".encode()
        ).hexdigest()
        return {
            "tx_hash": fake_tx,
            "block_number": int(t.time()) % 100000,
            "verified": True,
            "network": "Simulation (Ganache offline)",
        }


blockchain_service = BlockchainService()
