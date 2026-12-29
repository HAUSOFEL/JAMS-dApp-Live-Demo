import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mockMapMarkers, mockProfiles, mockReels } from "./mock-data"
import { searchJams, tagDirectory, updateRecentSearches, validateRecentSearches, type SearchDataset } from "./search"

const profiles = Object.values(mockProfiles)
const data: SearchDataset = {
  profiles,
  reels: mockReels,
  posts: profiles.flatMap((profile) => profile.posts.map((post) => ({ key: `${profile.creator.id}-${post.id}`, post, profile }))),
  places: mockMapMarkers,
}

describe("JAMS discovery search", () => {
  test("blank queries do not invent results", () => {
    assert.deepEqual(searchJams(data, "  ").profiles, [])
    assert.deepEqual(searchJams(data, "").reels, [])
  })

  test("creator searches match names and @handles", () => {
    const results = searchJams(data, "@dj_shadow")
    assert.deepEqual(results.profiles.map((profile) => profile.creator.id), ["shadow"])
    assert.equal(results.reels.length, 0)
  })

  test("hashtags find matching creators and media", () => {
    const results = searchJams(data, "#powermoves")
    assert.equal(results.profiles.some((profile) => profile.creator.id === "aria"), true)
    assert.equal(results.reels.some((reel) => reel.id === "r3"), true)
    assert.equal(results.posts.length > 0, true)
  })

  test("location searches find profiles and event places", () => {
    const results = searchJams(data, "Toronto")
    assert.equal(results.profiles.some((profile) => profile.creator.id === "to"), true)
    assert.equal(results.places.some((place) => place.id === "m3"), true)
  })

  test("tag directory counts unique media", () => {
    const breaking = tagDirectory(data).find((entry) => entry.tag === "breaking")
    assert.equal(Boolean(breaking && breaking.count > 4), true)
  })

  test("recent searches are unique, latest first and bounded", () => {
    assert.deepEqual(updateRecentSearches(["#cypher", "Aria"], "aria"), ["aria", "#cypher"])
    assert.deepEqual(updateRecentSearches([], "   "), [])
    assert.deepEqual(validateRecentSearches([" #cypher ", 42, "Aria"]), ["#cypher", "Aria"])
  })
})
