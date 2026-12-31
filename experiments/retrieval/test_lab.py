import math
import unittest
from unittest.mock import patch
import lab

class RetrievalTests(unittest.TestCase):
    def test_cosine_inputs(self):
        self.assertEqual(lab.normalize([3,4]),[.6,.8])
        for v in ([0,0],[math.inf],[math.nan]):
            with self.assertRaises(ValueError):
                lab.normalize(v)

    def test_empty_keyword_does_not_invent_hits(self):
        result=lab.rank({"steps":[]},{"text":0.5,"single":0.7})
        self.assertEqual(result["keyword"],[])
        self.assertEqual(result["hybrid"],["single","text"])

    def test_reranking_can_erase_exact_signal(self):
        result=lab.rank({"steps":[{"intent":"single","keywords":["radio"],"selected":True}]},
                        {"multiple":0.75,"single":0.7})
        self.assertEqual(result["hybrid"][0],"single")
        self.assertEqual(result["rerank"][0],"multiple")

    def test_policy_does_not_promote_unknown_or_negated_query(self):
        with patch.object(lab,'embed',side_effect=lambda texts:[[1.] for _ in texts]):
            rows=lab.retrieve(["Where is the nearest ATM?","不要弹窗","dialog"],"demo")["results"]
        self.assertEqual([r["action"] for r in rows],["VERIFY","VERIFY","REUSE"])
