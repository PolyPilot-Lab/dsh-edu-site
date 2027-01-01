import credits from '../data/credits.json';

export function GET() {
  return Response.json(credits);
}
