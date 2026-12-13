import type { Edge, KnowledgeGraph } from '../models/schemas'

const edgeKey = (edge: Edge) => JSON.stringify([edge.prerequisite, edge.dependent])

// O(E) time and space. Keep the first instance of each edge.
export function uniqueEdges(edges: readonly Edge[]) {
  const seen = new Set<string>()
  const unique: Edge[] = []
  const duplicates: Edge[] = []
  for (const edge of edges) {
    const key = edgeKey(edge)
    if (seen.has(key)) duplicates.push(edge)
    else {
      seen.add(key)
      unique.push(edge)
    }
  }
  return { unique, duplicates }
}

function adjacency(ids: Iterable<string>, edges: readonly Edge[]) {
  const incoming = new Map(Array.from(ids, id => [id, [] as string[]]))
  const outgoing = new Map(Array.from(incoming.keys(), id => [id, [] as string[]]))
  for (const { prerequisite, dependent } of edges) {
    outgoing.get(prerequisite)!.push(dependent)
    incoming.get(dependent)!.push(prerequisite)
  }
  return { incoming, outgoing }
}

// Kahn's algorithm, O(V + E) time and space. A short result signals a cycle.
function kahn({ incoming, outgoing }: ReturnType<typeof adjacency>) {
  const degrees = new Map(Array.from(incoming, ([id, parents]) => [id, parents.length]))
  const order = [...degrees.keys()].filter(id => degrees.get(id) === 0)
  for (let cursor = 0; cursor < order.length; cursor++) {
    for (const child of outgoing.get(order[cursor])!) {
      const remaining = degrees.get(child)! - 1
      degrees.set(child, remaining)
      if (remaining === 0) order.push(child)
    }
  }
  return order
}

// O(V + E + P), where P is the number of declared prerequisite IDs.
export function validateGraph(graph: KnowledgeGraph) {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const concept of graph.concepts) {
    if (ids.has(concept.id)) errors.push(`Duplicate concept: ${concept.id}`)
    ids.add(concept.id)
  }
  const { unique, duplicates } = uniqueEdges(graph.edges)
  for (const edge of duplicates) errors.push(`Duplicate edge: ${edgeKey(edge)}`)
  const valid = unique.filter(edge => {
    if (!ids.has(edge.prerequisite) || !ids.has(edge.dependent)) {
      errors.push(`Invalid concept reference: ${edgeKey(edge)}`)
      return false
    }
    if (edge.prerequisite === edge.dependent) errors.push(`Self-loop: ${edge.prerequisite}`)
    return true
  })
  const links = adjacency(ids, valid)
  for (const concept of graph.concepts) {
    const declared = new Set(concept.prerequisiteIds)
    const actual = links.incoming.get(concept.id)!
    if (declared.size !== concept.prerequisiteIds.length || actual.length !== declared.size ||
        actual.some(id => !declared.has(id)) || [...declared].some(id => !ids.has(id))) {
      errors.push(`Invalid prerequisite declarations: ${concept.id}`)
    }
  }
  if (kahn(links).length !== ids.size) errors.push('Graph contains a cycle')
  return errors
}

// Traversal visits each reachable vertex and edge once. Reachability includes the starting vertex.
function traverse(id: string, links: ReadonlyMap<string, readonly string[]>) {
  const seen = new Set<string>()
  if (!links.has(id)) return seen
  const stack = [id]
  seen.add(id)
  while (stack.length) {
    for (const neighbor of links.get(stack.pop()!)!) {
      if (seen.has(neighbor)) continue
      seen.add(neighbor)
      stack.push(neighbor)
    }
  }
  return seen
}

export function indexGraph(graph: KnowledgeGraph) {
  const errors = validateGraph(graph)
  if (errors.length) throw new Error(errors.join('; '))
  const concepts = new Map(graph.concepts.map(concept => [concept.id, concept]))
  const links = adjacency(concepts.keys(), graph.edges)
  function related(id: string, map: ReadonlyMap<string, readonly string[]>) {
    const result = traverse(id, map)
    result.delete(id)
    return [...result]
  }
  return {
    concepts,
    topologicalOrder: kahn(links),
    directPrerequisites: (id: string) => [...(links.incoming.get(id) ?? [])],
    directDependents: (id: string) => [...(links.outgoing.get(id) ?? [])],
    transitivePrerequisites: (id: string) => related(id, links.incoming),
    dependents: (id: string) => related(id, links.outgoing),
    canReach: (from: string, to: string) => traverse(from, links.outgoing).has(to),
  }
}

export type GraphIndex = ReturnType<typeof indexGraph>
