"""Check a supplied lesson43 practice record offline, not a running deployment."""
import argparse
from datetime import datetime
import json
from pathlib import Path
from urllib.parse import urlsplit


def origin(value):
    """Compare scheme/host/effective port, not API path or query. Refuse secrets."""
    if not isinstance(value, str) or not value or any(c.isspace() for c in value):
        raise ValueError('Supply an absolute HTTP(S) URL without whitespace')
    url = urlsplit(value)
    if url.scheme not in ('http', 'https') or not url.hostname or url.username is not None or url.password is not None:
        raise ValueError('Only credential-free absolute HTTP(S) URLs are supported')
    # This exercise needs no query, fragment or token fields in evidence.
    if url.query or url.fragment:
        raise ValueError('Remove query/fragment from the sanitized request URL')
    port = url.port
    if port == 0:
        raise ValueError('Port zero is not an observed API destination')
    return (url.scheme, url.hostname.lower(), port if port is not None else (443 if url.scheme == 'https' else 80))


def timestamp(value):
    if not isinstance(value, str):
        raise ValueError('UTC timestamp must be text')
    try:
        result = datetime.strptime(value, '%Y-%m-%dT%H:%M:%SZ')
    except ValueError as error:
        raise ValueError('Use exact UTC YYYY-MM-DDTHH:MM:SSZ timestamps') from error
    if result.strftime('%Y-%m-%dT%H:%M:%SZ') != value:
        raise ValueError('Use zero-padded UTC timestamps')
    return result


def evaluate(record):
    if not isinstance(record, dict) or record.get('scope') != 'offline-practice-observations':
        raise ValueError('Label the record offline-practice-observations')
    known = record['knownGood']
    actual = record['observed']
    if not isinstance(known, dict) or not isinstance(actual, dict):
        raise ValueError('knownGood and observed must be objects')
    if not isinstance(known['deployId'], str) or not known['deployId'].strip():
        raise ValueError('Known-good deploy identity is required')
    if not isinstance(actual['deployId'], str) or not actual['deployId'].strip():
        raise ValueError('Observed deploy identity is required')
    site = origin(known['mainAddress'])
    main = origin(actual['checkedAddress'])
    # A permalink is not the published main address, even on the same origin.
    if urlsplit(known['mainAddress']).path != urlsplit(actual['checkedAddress']).path or site != main:
        raise ValueError('Observe the recorded main address, not an artifact permalink')
    expected_origin = origin(known['apiOrigin'])
    if urlsplit(known['apiOrigin']).path not in ('', '/'):
        raise ValueError('Known-good API origin must not contain an API path')
    request = actual.get('requestUrl')
    matching_origin = None if request is None else origin(request) == expected_origin
    for name in ('listPassed', 'detailPassed', 'freshRequestObserved'):
        if type(actual.get(name)) is not bool:
            raise ValueError(f'{name} must be an actual boolean')
    start = timestamp(record['startedUtc'])
    observed = timestamp(actual['checkedUtc'])
    if observed < start:
        raise ValueError('Observation precedes the exercise start')
    checks = {
        'deployMatches': actual['deployId'] == known['deployId'],
        'freshRequestObserved': actual['freshRequestObserved'] and request is not None,
        'originMatches': matching_origin is True,
        'listPassed': actual['listPassed'],
        'detailPassed': actual['detailPassed'],
    }
    passed = all(checks.values())
    diagnosis = []
    if not checks['deployMatches']:
        diagnosis.append('Wrong artifact selection; select the recorded known-good artifact, not a neighboring successful ID.')
    if not checks['freshRequestObserved']:
        diagnosis.append('No fresh request evidence; repeat the intended read-only action before comparing origins.')
    elif not checks['originMatches']:
        diagnosis.append('Public configuration mismatch; republishing the identical built artifact cannot rewrite its browser configuration.')
    if not checks['listPassed'] or not checks['detailPassed']:
        diagnosis.append('Read-only journey failed; a correct ID or origin does not establish recovered behavior.')
    finish = record.get('verifiedFinishUtc')
    elapsed = None
    if finish is not None:
        if not passed:
            raise ValueError('Do not set a verified finish while recovery checks fail')
        end = timestamp(finish)
        if end < observed:
            raise ValueError('Verified finish must include the final observation')
        elapsed = (end - start).total_seconds()
    return {
        'scope': 'Offline consistency check of supplied practice observations only; no HTTP, browser, hosting or production verification.',
        'checks': checks, 'allSuppliedChecksAgree': passed,
        'recordComplete': passed and finish is not None,
        'elapsedSeconds': elapsed,
        'diagnosis': diagnosis or (['Checks agree, but verified UTC finish is not recorded.'] if finish is None else []),
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('record', type=Path)
    args = parser.parse_args()
    try:
        result = evaluate(json.loads(args.record.read_text()))
    except (ValueError, KeyError, TypeError) as error:
        parser.exit(2, f'Invalid practice record: {error}\n')
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result['recordComplete'] else 1)
