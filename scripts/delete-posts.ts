import { getPayload } from 'payload'
import config from '../src/payload.config'
const payload = await getPayload({ config })
const slugs = (process.env.DELETE_SLUGS ?? '').split(',').filter(Boolean)
for (const slug of slugs) {
  const r = await payload.delete({ collection: 'posts', where: { slug: { equals: slug } } })
  console.log('deleted', slug, r.docs.length)
}
process.exit(0)
