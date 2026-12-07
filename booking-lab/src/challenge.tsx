import { ContractChallenge as Starter } from './foundation/ContractChallenge'
import { ContractChallenge as Solution } from './foundation/ContractChallengeSolution'
import { mount } from './mount'

const showSolution = new URLSearchParams(window.location.search).get('solution') === '1'
mount(<main><h1>Contract challenge: {showSolution ? 'solution' : 'starter'}</h1>{showSolution ? <Solution /> : <Starter />}</main>)
