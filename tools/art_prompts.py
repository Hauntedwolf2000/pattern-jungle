"""Make the game pictures with the Codex CLI image tool, one folder per picture."""
import concurrent.futures, pathlib, shutil, subprocess, sys
work = pathlib.Path(__file__).resolve().parent
STYLE = ("Style: calm hand-painted storybook illustration for 11 year old students, soft muted jungle greens, warm parchment, "
         "terracotta and ochre, gentle shading, clean simple shapes, thin warm brown outline, not glossy, not neon, uncluttered.")
CLEAR = "Background: fully transparent PNG with a real alpha channel, no floor, no background shadow."
NOTEXT = "No text, letters, numbers, logos, watermarks, borders or grid lines anywhere in the image."
SHEETS = {
    "guide": f"A sprite sheet laid out as an exact grid of 2 columns by 2 rows with wide empty margins, showing the same character in all four cells: "
             f"a small friendly green parrot explorer wearing a khaki explorer hat and a tiny satchel, full body, facing the viewer. "
             f"Cell 1 smiling and waving, cell 2 pointing down with one wing, cell 3 thinking with wing on chin, cell 4 cheering with both wings up. {CLEAR} {STYLE} {NOTEXT}",
    "places": f"A sprite sheet laid out as an exact grid of 3 columns by 2 rows with wide empty margins, one separate item centred in each cell, "
              f"each seen from a slight top angle like a game map landmark: 1 an explorer base camp tent with a small campfire, 2 a rope and vine bridge, "
              f"3 a small ancient stone temple with two carved totem poles, 4 an old stone archway gate with vines, 5 a mountain peak with an open treasure chest at its foot, "
              f"6 an empty wooden mine cart on two wheels seen from the side. {CLEAR} {STYLE} {NOTEXT}",
    "ground": f"A wide landscape background of a jungle map seen from above: pale sage green ground, one gentle narrow blue river running from top to bottom about a third from the left, "
              f"clusters of small round trees and bushes mostly along the outer edges, large calm open areas across the middle. No paths, no roads, no buildings, no bridges. {STYLE} {NOTEXT}",
    "coin": f"ONE single gold game coin seen straight from the front, filling most of a square image, thick raised rim, a simple raised five-pointed star in the centre, "
            f"warm amber gold with a soft highlight. {CLEAR} {STYLE} {NOTEXT}",
    "flight": f"A sprite sheet for a flapping animation, laid out as an exact grid of 2 columns by 2 rows with wide empty margins. All four cells show the SAME parrot as the attached reference picture "
              f"(same green feathers, khaki explorer hat, orange neckerchief, satchel) really FLYING, seen from the side facing RIGHT, body tilted horizontal, head forward, tail streaming behind, feet tucked up. "
              f"Body, head and size are identical and in the same place in every cell; only the wings move, in this order: cell 1 wings raised high above the back, cell 2 wings stretched out level at mid stroke, "
              f"cell 3 wings swept fully down below the belly, cell 4 wings half raised on the way back up. Natural bird wings with layered flight feathers. {CLEAR} {STYLE} {NOTEXT}",
    "emblems": f"A sprite sheet laid out as an exact grid of 3 columns by 3 rows with wide empty margins, one separate round jungle charm centred in each cell, all nine the same size with the same carved wooden rim: "
               f"1 a green tree frog leaping, 2 a bamboo drum with two beaters, 3 two butterflies, one blue and one orange, 4 a carved totem face, 5 a stone staircase of growing steps, "
               f"6 a piece of golden honeycomb, 7 two neat rows of red berries on a vine, 8 a small pyramid of stacked stone cubes, 9 a bunch of three balloons. {CLEAR} {STYLE} {NOTEXT}",
    "pieces": f"A sprite sheet of game pieces laid out as an exact grid of 4 columns by 3 rows with very wide empty margins, one separate object centred in each cell, never touching another, no rims or frames around them: "
              f"1 a sitting green tree frog seen from the front, 2 a round bamboo drum head seen straight from above with a plain empty pale centre, 3 a blue butterfly with open wings, 4 an orange butterfly with open wings, "
              f"5 one square sandstone block seen straight from the front, 6 one square mossy green stone block seen straight from the front, 7 one single round red berry, 8 one single round golden yellow berry, "
              f"9 a terracotta red balloon with a small knot, 10 a sage green balloon with a small knot, 11 a dusty blue balloon with a small knot, 12 a golden honey drop. {CLEAR} {STYLE} {NOTEXT}",
}
REFERENCE = {"flight": "reference.png"} # put the picture next to the sheet's folder before running

def make(name):
    d = work / name
    d.mkdir(exist_ok=True)
    out = d / f"{name}.png"
    if out.exists():
        return name, True
    prompt = f"Use your image generation tool to create ONE image and save it in the current folder as {name}.png. Do not write any other files. {SHEETS[name]}"
    with open(d / "log.txt", "w", encoding="utf-8") as log:
        ref = ["-i", str(work / REFERENCE[name])] if name in REFERENCE else []
        subprocess.run(["cmd.exe", "/d", "/s", "/c", "codex", "exec", *ref, "--skip-git-repo-check", "-s", "workspace-write", "-c", "approval_policy=never", "-"],
                       cwd=d, input=prompt, text=True, encoding="utf-8", stdout=log, stderr=subprocess.STDOUT, timeout=900)
    pngs = sorted(d.glob("*.png"), key=lambda p: p.stat().st_mtime)
    if pngs and pngs[-1] != out:
        shutil.copy(pngs[-1], out)
    return name, out.exists()

with concurrent.futures.ThreadPoolExecutor(3) as pool:
    for name, ok in pool.map(make, sys.argv[1:] or SHEETS):
        print(name, "done" if ok else "FAILED", flush=True)
