"""Offline lesson43 exercise regression. No servers or external requests."""
from copy import deepcopy
import json
from pathlib import Path
import unittest
from check_recovery_record import evaluate, origin

ROOT = Path(__file__).resolve().parents[1] / 'recovery-exercise'


class RecoveryRecordTests(unittest.TestCase):
    def record(self, name='solution'):
        return json.loads((ROOT / f'{name}.json').read_text())

    def test_all_independent_failures_remain_open(self):
        expected = {'wrong-selection': 'deployMatches', 'wrong-configuration': 'originMatches',
                    'failed-journey': 'detailPassed', 'no-request': 'freshRequestObserved'}
        for name, check in expected.items():
            with self.subTest(name=name):
                result = evaluate(self.record(name))
                self.assertFalse(result['checks'][check])
                self.assertFalse(result['recordComplete'])
                self.assertIsNone(result['elapsedSeconds'])
                self.assertTrue(result['diagnosis'])

    def test_solution_includes_final_verification_time(self):
        result = evaluate(self.record())
        self.assertTrue(result['recordComplete'])
        self.assertEqual(result['elapsedSeconds'], 130)

    def test_paths_do_not_change_origin_but_scheme_host_and_port_do(self):
        self.assertEqual(origin('https://EXAMPLE.invalid:443/a'), origin('https://example.invalid/b'))
        for value in ['http://example.invalid/a', 'https://other.invalid/a', 'https://example.invalid:444/a']:
            self.assertNotEqual(origin(value), origin('https://example.invalid/a'))

    def test_wrong_artifact_does_not_redefine_baseline(self):
        record = self.record('wrong-selection'); original = deepcopy(record)
        result = evaluate(record)
        self.assertEqual(record, original)
        self.assertFalse(result['checks']['deployMatches'])
        self.assertTrue(result['checks']['originMatches'])

    def test_configuration_is_separate_from_response_failure(self):
        result = evaluate(self.record('failed-journey'))
        self.assertTrue(result['checks']['originMatches'])
        self.assertFalse(result['allSuppliedChecksAgree'])
        self.assertNotIn('Public configuration mismatch', ' '.join(result['diagnosis']))

    def test_stale_request_is_not_evidence(self):
        row = self.record(); row.pop('verifiedFinishUtc'); row['observed']['freshRequestObserved'] = False
        self.assertFalse(evaluate(row)['recordComplete'])

    def test_finish_is_not_a_publish_acceptance_time(self):
        row = self.record(); row['verifiedFinishUtc'] = '2026-01-01T12:01:00Z'
        with self.assertRaises(ValueError): evaluate(row)
        row = self.record('failed-journey'); row['verifiedFinishUtc'] = '2026-01-01T12:02:10Z'
        with self.assertRaises(ValueError): evaluate(row)

    def test_missing_finish_keeps_record_incomplete(self):
        row = self.record(); row.pop('verifiedFinishUtc')
        result = evaluate(row)
        self.assertTrue(result['allSuppliedChecksAgree']); self.assertFalse(result['recordComplete'])

    def test_permalink_cannot_replace_main_address(self):
        row = self.record(); row['observed']['checkedAddress'] += 'deploy/fixture-baseline-A'
        with self.assertRaises(ValueError): evaluate(row)

    def test_invalid_times_and_booleans_rejected(self):
        for value in ['2026-1-1T12:00:00Z','2026-01-01T12:00:00+00:00',None]:
            row=self.record(); row['startedUtc']=value
            with self.subTest(value=value), self.assertRaises(ValueError): evaluate(row)
        row=self.record(); row['observed']['listPassed']='true'
        with self.assertRaises(ValueError): evaluate(row)

    def test_no_secrets_or_relative_urls(self):
        for value in ['/api/bookings','file:///etc/hosts','https://name:secret@example.invalid','https://example.invalid/?token=x','https://example.invalid/#token','http://example.invalid:0']:
            with self.subTest(value=value), self.assertRaises(ValueError): origin(value)


if __name__ == '__main__':
    unittest.main(verbosity=2)
