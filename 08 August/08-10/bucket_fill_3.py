def bucket_fill(grid, target_color):
    rows = len(grid)
    columns = len(grid[0])

    # --- PART 1: Group connected cells of the same color into "regions" ---

    # Stores which region number each cell belongs to (-1 = unassigned)
    region_grid = [[-1 for _ in row] for row in grid]
    
    # List of all regions. Each item has:
    # id: number (0, 1, 2, ...)
    # color: the color of this group of cells
    # neighbors: a Set of other region IDs that touch this region
    regions = []

    # The 4 directions we can step from a cell: up, down, left, right
    directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]

    for row in range(rows):
        for column in range(columns):
            # Skip cells that were already grouped into an earlier region
            if region_grid[row][column] != -1:
                continue

            # Create a brand-new region starting at (row, column)
            id = len(regions)
            color = grid[row][column]
            regions.append({ 'id': id, 'color': color, 'neighbors': set() })
            region_grid[row][column] = id

            # Use a small list ("queue") to find all connected cells of the same color
            queue = [[row, column]]

            while len(queue):
                check_row, check_column = queue.pop(0) # Take the next cell to check

                for direction_row, direction_column in directions:
                    neighbor_row = check_row + direction_row
                    neighbor_column = check_column + direction_column

                    # Check: inside grid? not grouped yet? same color?
                    if (
                        0 <= neighbor_row < rows 
                        and 0 <= neighbor_column < columns 
                        and region_grid[neighbor_row][neighbor_column] == -1 
                        and grid[neighbor_row][neighbor_column] == color
                    ):
                        region_grid[neighbor_row][neighbor_column] = id # Put this cell into the same region
                        queue.append([neighbor_row, neighbor_column])   # Check its neighbors too

    # If the whole grid is already 1 solid region, we need 0 clicks (or 1 to recolor)
    if len(regions) == 1:
        return 0 if regions[0]['color'] == target_color else 1

    # --- PART 2: Record which regions touch each other ---

    for row in range(rows):
        for column in range(columns):
            current_cell_region_id = region_grid[row][column] # Region ID of current cell

            for direction_row, direction_column in directions:
                neighbor_row = row + direction_row
                neighbor_column = column + direction_column

                if 0 <= neighbor_row < rows and 0 <= neighbor_column < columns:
                    neighbor_region_id = region_grid[neighbor_row][neighbor_column] # Region ID of neighboring cell

                    # Different IDs mean two separate regions touch along this edge
                    if current_cell_region_id != neighbor_region_id:
                        regions[current_cell_region_id]['neighbors'].add(neighbor_region_id)
                        regions[neighbor_region_id]['neighbors'].add(current_cell_region_id)

    # --- PART 3: Try click sequences in order of fewest clicks first ---

    # Remembers situations we already checked so we don't repeat them
    visited = set()

    # Holds situations to explore. Each item has:
    # - absorbed: Set of region IDs merged into our growing patch so far
    # - color: current color of our growing patch
    # - clicks: how many clicks we have used so far
    queue = []

    # Turn a situation into a unique string key, e.g. "0,2|B"
    def make_key(absorbed, color):
        return f"{','.join(map(str, sorted(list(absorbed))))}|{color}"

    # Start with each region as its own initial patch (0 clicks used)
    for region in regions:
        absorbed = set([region['id']])
        key = make_key(absorbed, region['color'])
        visited.add(key)
        queue.append({ 'absorbed': absorbed, 'color': region['color'], 'clicks': 0 })

    while(len(queue)):
        # Always process the oldest item first -> guarantees shortest click count first
        absorbed, color, clicks = queue.pop(0).values()

        # Did we merge every region in the grid?
        if len(absorbed) == len(regions):
            # If we already have the target color, we're done; otherwise +1 click to switch
            return clicks if color == target_color else clicks + 1

        # Collect all colors of unabsorbed regions that touch our current patch
        neighbor_colors = set()
        for region_id in absorbed:
            for neighbor_region_id in regions[region_id]['neighbors']:
                if neighbor_region_id not in absorbed:
                    neighbor_colors.add(regions[neighbor_region_id]['color'])

        # Try clicking to turn our patch into each neighboring color
        for next_color in neighbor_colors:
            if next_color == color:
                continue # Switching to our own color does nothing new

            # Copy our current patch so other branches stay untouched
            next_absorbed = absorbed.copy()

            # Absorb every touching region that has `nextColor`
            for region_id in absorbed:
                for neighbor_region_id in regions[region_id]['neighbors']:
                    if neighbor_region_id not in next_absorbed and regions[neighbor_region_id]['color'] == next_color:
                        next_absorbed.add(neighbor_region_id)

            next_clicks = clicks + 1

            # Check if this click merged the entire grid
            if len(next_absorbed) == len(regions):
                return next_clicks if next_color == target_color else next_clicks + 1

            # Save this new situation if we haven't seen it before
            key = make_key(next_absorbed, next_color)

            if key not in visited:
                visited.add(key)
                queue.append({ 'absorbed': next_absorbed, 'color': next_color, 'clicks': next_clicks })

# --- TEST SUITE ---

tests_text = r'''
1. bucket_fill([["B", "B"], ["B", "B"]], "R") should return 1.
2. bucket_fill([["G", "G", "G"], ["G", "G", "G"], ["G", "G", "G"]], "G") should return 0.
3. bucket_fill([["P", "P", "Y"], ["Y", "P", "Y"], ["Y", "P", "P"]], "O") should return 2.
4. bucket_fill([["G", "Y", "C", "C"], ["Y", "Y", "Y", "B"], ["C", "Y", "B", "B"], ["C", "B", "B", "C"]], "R") should return 4.
5. bucket_fill([["G", "G", "O", "O"], ["G", "Y", "B", "Y"], ["B", "Y", "B", "Y"], ["B", "Y", "B", "Y"], ["G", "G", "G", "G"]], "P") should return 5.
6. bucket_fill([["R", "G", "R", "G"], ["R", "G", "R", "G"], ["B", "B", "B", "B"], ["B", "B", "B", "B"], ["R", "G", "R", "G"]], "Y") should return 3.
'''

import re

tests_regex = re.compile(r"(?P<number>\d+)\.\s(?P<function_call>.+) should return (?P<output>.+?)\.?$", re.MULTILINE)
test_data = [item.groupdict() for item in re.finditer(tests_regex, tests_text)]

def run_tests(test_data):
    print("——————————————————————————",
        "\n🧪 Starting Verification...",
        "\n——————————————————————————")

    fail_count = 0

    for test in test_data:
        function_call_output = eval(test['function_call'])
        test_output = eval(test['output'])
        
        if function_call_output == test_output:
            print(f"{test['number']}.✅ PASS - Function Call:\n{test['function_call']}")
        else:
            print(f"{test['number']}.❌ FAIL - Function Call:\n{test['function_call']}\nExpected:\n{test_output}\nGot:\n{function_call_output}")
            fail_count += 1

        print("————————————————————————————")

    print(
        f"⚠️ WARNING: {fail_count}/{len(test_data)} tests FAILED." if fail_count
        else "🎉 SUCCESS: All tests PASSED."
    )

run_tests(test_data)