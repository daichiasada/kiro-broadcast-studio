import type { BeaconState } from './health'
import type { FactoryInfo } from './factory'

export type TileState = 'on' | 'warn' | 'off' | 'alert'

export interface AwsService {
  id: string
  name: string
  /** What it does in this app. */
  what: string
  /** Where the visitor can see it. */
  where: string
  /** Official documentation. */
  docUrl: string
  /** True for tools that build the app rather than services that run it. */
  buildTool?: boolean
}

/** Only services this app really uses. Add a service here only when the code uses it. */
export const SERVICES: AwsService[] = [
  {
    id: 'amplify',
    name: 'AWS Amplify',
    what: 'Hosts this web app and its small API, deploys it with one command, and runs the backend (database and sign-in). It is built to run in Tokyo (ap-northeast-1). In local development the same stack runs in Docker.',
    where: 'The whole app: the page you are looking at.',
    docUrl: 'https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html',
  },
  {
    id: 'postgres',
    name: 'PostgreSQL 17',
    what: 'The Amplify backend database. It keeps every Kiro, event and log, and row-level security makes each guest see only their own rows. Locally it runs in Docker.',
    where: 'Reload the page: your Kiros and history are still there, and only yours.',
    docUrl: 'https://docs.aws.amazon.com/amplify/latest/userguide/backend-how-it-works.html',
  },
  {
    id: 'auth',
    name: 'Better Auth',
    what: 'The sign-in that Amplify runs for you. Here it signs you in as an automatic guest with a hidden account, so nobody needs a password.',
    where: 'You were signed in the moment the page opened. The footer lets you start over.',
    docUrl: 'https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth.html',
  },
  {
    id: 'bedrock',
    name: 'Amazon Bedrock',
    what: 'Writes the speech bubbles of Programming, Gateway and Ops when something happens. If Bedrock cannot answer, fixed lines are used and the tile says "Offline replies". Local demos have no AWS credentials, so they use the fixed lines.',
    where: 'Press Gateway Spike, or ask the ad agency for a CM, and read the station log.',
    docUrl: 'https://aws.amazon.com/bedrock/',
  },
  {
    id: 'health',
    name: 'AWS Health',
    what: 'The public AWS Health Dashboard, read through our server. A new problem in the home Region (Tokyo) cuts the broadcast for an emergency bulletin. Events elsewhere are only listed.',
    where: 'This tile, the AWS Health list under the buttons, and the breaking news drill.',
    docUrl: 'https://docs.aws.amazon.com/health/latest/ug/aws-health-dashboard-status.html',
  },
  {
    id: 'kiro',
    name: 'Kiro',
    what: 'The tool this world was built with. Requirements, design and tasks live as specs in the .kiro folder, and steering files keep the rules, such as official sources only.',
    where: 'The .kiro folder of the repository. Engineer Kiro stands for it.',
    docUrl: 'https://kiro.dev/',
    buildTool: true,
  },
  {
    id: 'factory',
    name: 'Software factory',
    what: 'The agents that build this app from GitHub issues. The state comes from the public GitHub issues, pull requests and Actions runs of this repository, read through our server and cached for 5 minutes. The status of Kiro cloud sessions is not shown.',
    where: 'This tile. It says Working, Idle, Stopped or Unavailable in words.',
    docUrl: 'https://kiro.dev/docs/',
    buildTool: true,
  },
]

export const serviceById = (id: string) => SERVICES.find((s) => s.id === id)

export interface Tile { id: string; name: string; sub: string; state: TileState }

/** Turns the app state into what each tile shows. Honest by design: it never claims more than is true. */
export function serviceTiles(input: {
  beacon: { state: BeaconState; text: string }
  lastSource: 'bedrock' | 'fallback' | null
  factory: Pick<FactoryInfo, 'state' | 'sub'>
}): Tile[] {
  const { beacon, lastSource, factory: fac } = input
  const health: Tile =
    beacon.state === 'alert'
      ? { id: 'health', name: 'AWS Health', sub: beacon.text, state: 'alert' }
      : beacon.state === 'offline' || beacon.state === 'checking'
        ? { id: 'health', name: 'AWS Health', sub: beacon.text, state: 'off' }
        : { id: 'health', name: 'AWS Health', sub: beacon.text, state: beacon.state === 'elsewhere' ? 'warn' : 'on' }
  const bedrock: Tile =
    lastSource === 'bedrock'
      ? { id: 'bedrock', name: 'Amazon Bedrock', sub: 'Live replies', state: 'on' }
      : lastSource === 'fallback'
        ? { id: 'bedrock', name: 'Amazon Bedrock', sub: 'Offline replies', state: 'warn' }
        : { id: 'bedrock', name: 'Amazon Bedrock', sub: 'Not used yet', state: 'off' }
  return [
    { id: 'amplify', name: 'AWS Amplify', sub: 'Hosting, backend', state: 'on' },
    { id: 'postgres', name: 'PostgreSQL 17', sub: 'Kiros, events, logs', state: 'on' },
    { id: 'auth', name: 'Better Auth', sub: 'Guest sign-in', state: 'on' },
    bedrock,
    health,
    { id: 'kiro', name: 'Kiro', sub: 'Built with specs', state: 'on' },
    { id: 'factory', name: 'Factory', sub: fac.sub, state: fac.state },
  ]
}
