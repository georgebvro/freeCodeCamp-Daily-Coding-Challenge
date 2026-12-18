function bucketFill(grid, targetColor) {
  const rows = grid.length;
  const columns = grid[0].length;

  // --- PART 1: Group connected cells of the same color into "regions" ---

  // Stores which region number each cell belongs to (-1 = unassigned)
  const regionGrid = Array.from({ length: rows }, () => new Array(columns).fill(-1));

  // List of all regions. Each item has:
  // - id: number (0, 1, 2, ...)
  // - color: the color of this group of cells
  // - neighbors: a Set of other region IDs that touch this region
  const regions = [];

  // The 4 directions we can step from a cell: up, down, left, right
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  for (let row = 0; row < rows; ++row) {
    for (let column = 0; column < columns; ++column) {
      // Skip cells that were already grouped into an earlier region
      if (regionGrid[row][column] !== -1) {
        continue;
      }

      // Create a brand-new region starting at (row, column)
      const id = regions.length;
      const color = grid[row][column];
      regions.push({ id, color, neighbors: new Set() });
      regionGrid[row][column] = id;

      // Use a small list ("queue") to find all connected cells of the same color
      const queue = [[row, column]];

      while (queue.length) {
        const [checkRow, checkColumn] = queue.shift(); // Take the next cell to check

        for (const [directionRow, directionColumn] of directions) {
          const neighborRow = checkRow + directionRow;
          const neighborColumn = checkColumn + directionColumn;

          // Check: inside grid? not grouped yet? same color?
          if (
            0 <= neighborRow && neighborRow < rows 
            && 0 <= neighborColumn && neighborColumn < columns 
            && regionGrid[neighborRow][neighborColumn] === -1 
            && grid[neighborRow][neighborColumn] === color
          ) {
            regionGrid[neighborRow][neighborColumn] = id; // Put this cell into the same region
            queue.push([neighborRow, neighborColumn]);    // Check its neighbors too
          }
        }
      }
    }
  }

  // If the whole grid is already 1 solid region, we need 0 clicks (or 1 to recolor)
  if (regions.length === 1) {
    return regions[0].color === targetColor ? 0 : 1;
  }

  // --- PART 2: Record which regions touch each other ---

  for (let row = 0; row < rows; ++row) {
    for (let column = 0; column < columns; ++column) {
      const currentCellRegionId = regionGrid[row][column]; // Region ID of current cell

      for (const [directionRow, directionColumn] of directions) {
        const neighborRow = row + directionRow;
        const neighborColumn = column + directionColumn;

        if (0 <= neighborRow && neighborRow < rows && 0 <= neighborColumn && neighborColumn < columns) {
          const neighborRegionId = regionGrid[neighborRow][neighborColumn]; // Region ID of neighboring cell

          // Different IDs mean two separate regions touch along this edge
          if (currentCellRegionId !== neighborRegionId) {
            regions[currentCellRegionId].neighbors.add(neighborRegionId);
            regions[neighborRegionId].neighbors.add(currentCellRegionId);
          }
        }
      }
    }
  }

  // --- PART 3: Try click sequences in order of fewest clicks first ---

  // Remembers situations we already checked so we don't repeat them
  const visited = new Set();

  // Holds situations to explore. Each item has:
  // - absorbed: Set of region IDs merged into our growing patch so far
  // - color: current color of our growing patch
  // - clicks: how many clicks we have used so far
  const queue = [];

  // Turn a situation into a unique string key, e.g. "0,2|B"
  const makeKey = (absorbed, color) => `${Array.from(absorbed).sort((a, b) => a - b).join(",")}|${color}`;

  // Start with each region as its own initial patch (0 clicks used)
  for (const region of regions) {
    const absorbed = new Set([region.id]);
    const key = makeKey(absorbed, region.color);
    visited.add(key);
    queue.push({ absorbed, color: region.color, clicks: 0 });
  }

  while (queue.length) {
    // Always process the oldest item first -> guarantees shortest click count first
    const { absorbed, color, clicks } = queue.shift();

    // Did we merge every region in the grid?
    if (absorbed.size === regions.length) {
      // If we already have the target color, we're done; otherwise +1 click to switch
      return color === targetColor ? clicks : clicks + 1;
    }

    // Collect all colors of unabsorbed regions that touch our current patch
    const neighborColors = new Set();
    for (const regionId of absorbed) {
      for (const neighborRegionId of regions[regionId].neighbors) {
        if (!absorbed.has(neighborRegionId)) {
          neighborColors.add(regions[neighborRegionId].color);
        }
      }
    }

    // Try clicking to turn our patch into each neighboring color
    for (const nextColor of neighborColors) {
      if (nextColor === color) {
        continue; // Switching to our own color does nothing new
      } 

      // Copy our current patch so other branches stay untouched
      const nextAbsorbed = new Set(absorbed);

      // Absorb every touching region that has `nextColor`
      for (const regionId of absorbed) {
        for (const neighborRegionId of regions[regionId].neighbors) {
          if (!nextAbsorbed.has(neighborRegionId) && regions[neighborRegionId].color === nextColor) {
            nextAbsorbed.add(neighborRegionId);
          }
        }
      }

      const nextClicks = clicks + 1;

      // Check if this click merged the entire grid
      if (nextAbsorbed.size === regions.length) {
        return nextColor === targetColor ? nextClicks : nextClicks + 1;
      }

      // Save this new situation if we haven't seen it before
      const key = makeKey(nextAbsorbed, nextColor);
      
	  if (!visited.has(key)) {
        visited.add(key);
        queue.push({ absorbed: nextAbsorbed, color: nextColor, clicks: nextClicks });
      }
    }
  }
}

// --- TEST SUITE ---

const testsText = String.raw`
1. bucketFill([["B", "B"], ["B", "B"]], "R") should return 1.
2. bucketFill([["G", "G", "G"], ["G", "G", "G"], ["G", "G", "G"]], "G") should return 0.
3. bucketFill([["P", "P", "Y"], ["Y", "P", "Y"], ["Y", "P", "P"]], "O") should return 2.
4. bucketFill([["G", "Y", "C", "C"], ["Y", "Y", "Y", "B"], ["C", "Y", "B", "B"], ["C", "B", "B", "C"]], "R") should return 4.
5. bucketFill([["G", "G", "O", "O"], ["G", "Y", "B", "Y"], ["B", "Y", "B", "Y"], ["B", "Y", "B", "Y"], ["G", "G", "G", "G"]], "P") should return 5.
6. bucketFill([["R", "G", "R", "G"], ["R", "G", "R", "G"], ["B", "B", "B", "B"], ["B", "B", "B", "B"], ["R", "G", "R", "G"]], "Y") should return 3.
`;

const testsRegex = /(?<number>\d+)\.\s(?<functionCall>.+) should return (?<output>.+?)\.?$/gm;
const testData = [...testsText.matchAll(testsRegex).map(match => match.groups)];

function runTests(testData) {
  console.log("——————————————————————————",
            "\n🧪Starting Verification...",
            "\n——————————————————————————");

  let failCount = 0;
  
  testData.forEach(test => {
    const functionCallOutput = eval(test.functionCall);
    const testOutput = eval(`(${test.output})`);

    if (JSON.stringify(functionCallOutput) === JSON.stringify(testOutput)) {
      console.log(`${test.number}.✅PASS - Function Call: ${test.functionCall}`);
    } else {
      console.log(`${test.number}.❌FAIL - Function Call: ${test.functionCall}\nExpected: ${JSON.stringify(testOutput)}\nGot: ${JSON.stringify(functionCallOutput)}`);

      ++failCount;
    }
    console.log("————————————————————————————");
  })

  console.log(failCount
    ? `⚠️WARNING: ${failCount}/${testData.length} tests FAILED.`
    : "🎉SUCCESS: All tests PASSED."
  );
}

runTests(testData);