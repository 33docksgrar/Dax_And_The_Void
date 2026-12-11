namespace SpriteKind {
    export const EnemyShot = SpriteKind.create()
    export const MenuUI = SpriteKind.create()
    export const OrbitWeapon = SpriteKind.create()
    export const Boss = SpriteKind.create()
    export const XPGem = SpriteKind.create()
}
/**
 * --- Upgrade Menu State ---
 */
// --- Sprite References ---
function spawnBoss () {
    bossActive = true
    bossHp = 25 + level * 15
    bossSprite = sprites.create(bossImg, SpriteKind.Boss)
    bossSprite.setPosition(80, 25)
    bossSprite.follow(playerSprite, 15)
}
sprites.onOverlap(SpriteKind.OrbitWeapon, SpriteKind.EnemyShot, function (orbit, shot) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(shot)
})
sprites.onOverlap(SpriteKind.OrbitWeapon, SpriteKind.Enemy, function (orbit, enemy) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(enemy)
    info.changeScoreBy(10)
    dropGem(enemy.x, enemy.y)
})
// --- Menu Controls ---
controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
    if (choosingUpgrade) {
        menuIndex = (menuIndex + 2) % 3
        drawUpgradeMenu()
    }
})
function openUpgradeMenu () {
    choosingUpgrade = true
    controller.moveSprite(playerSprite, 0, 0)
    // Freeze all active enemies, shots, and bosses
    for (let e of sprites.allOfKind(SpriteKind.Enemy)) {
        e.follow(null)
        e.setVelocity(0, 0)
    }
    for (let s of sprites.allOfKind(SpriteKind.EnemyShot)) {
        s.setVelocity(0, 0)
    }
    for (let p of sprites.allOfKind(SpriteKind.Projectile)) {
        p.setVelocity(0, 0)
    }
    if (bossActive && bossSprite) {
        bossSprite.follow(null)
        bossSprite.setVelocity(0, 0)
    }
    // Build pool of available upgrades
    pool = [
    "+1 DAMAGE",
    "+20 BULLET SPD",
    "+15 MOVE SPD",
    "+25 XP MAGNET",
    "+1 LIFE"
    ]
    if (spreadLevel < 3) {
        pool.push("SPREAD SHOT UP")
    }
    if (orbitCount < 4) {
        pool.push("+1 ORBIT SHIELD")
    }
    if (!(hasRearShot)) {
        pool.push("REAR SHOT")
    }
    // Pick 3 unique random choices
    menuChoices = []
    while (menuChoices.length < 3 && pool.length > 0) {
        idx = randint(0, pool.length - 1)
        menuChoices.push(pool[idx])
        pool.removeAt(idx)
    }
    menuIndex = 0
    menuImg = image.create(144, 84)
    menuSprite = sprites.create(menuImg, SpriteKind.MenuUI)
    menuSprite.setPosition(80, 60)
    menuSprite.z = 100
    drawUpgradeMenu()
}
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (choosingUpgrade) {
        applyUpgrade(menuChoices[menuIndex])
    }
})
function applyUpgrade (choice: string) {
    if (choice == "SPREAD SHOT UP") {
        spreadLevel = Math.min(3, spreadLevel + 1)
    } else if (choice == "+1 ORBIT SHIELD") {
        orbitCount += 1
        newOrbit = sprites.create(orbitImg, SpriteKind.OrbitWeapon)
        orbitSprites.push(newOrbit)
    } else if (choice == "REAR SHOT") {
        hasRearShot = true
    } else if (choice == "+1 DAMAGE") {
        bulletDamage += 1
    } else if (choice == "+20 BULLET SPD") {
        bulletSpeed += 20
    } else if (choice == "+15 MOVE SPD") {
        playerSpeed += 15
    } else if (choice == "+25 XP MAGNET") {
        xpMagnetRange += 25
    } else if (choice == "+1 LIFE") {
        info.changeLifeBy(1)
    }
    // Close menu & resume gameplay
    sprites.destroy(menuSprite)
    choosingUpgrade = false
    controller.moveSprite(playerSprite, playerSpeed, playerSpeed)
    for (let f of sprites.allOfKind(SpriteKind.Enemy)) {
        f.follow(playerSprite, 35 + level * 2)
    }
    if (bossActive && bossSprite) {
        bossSprite.follow(playerSprite, 25)
    }
    if (level % 5 == 0 && !(bossActive)) {
        spawnBoss()
    }
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.XPGem, function (player2, gem) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(gem)
    xp += 10
    updateXPBar()
    if (xp >= xpNeeded) {
        levelUp()
    }
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Boss, function (player2, boss) {
    if (choosingUpgrade) {
        return
    }
    info.changeLifeBy(-1)
    player2.setPosition(80, 90)
})
function levelUp () {
    level += 1
    xp += 0 - xpNeeded
    xpNeeded = Math.floor(xpNeeded * 1.35)
    waveInLevel = 0
    updateXPBar()
    openUpgradeMenu()
}
// --- Collisions ---
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (proj, enemy) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(proj)
    sprites.destroy(enemy)
    info.changeScoreBy(10)
    dropGem(enemy.x, enemy.y)
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Boss, function (proj, boss) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(proj)
    bossHp += 0 - bulletDamage
    if (bossHp <= 0) {
        bossActive = false
        sprites.destroy(boss)
        info.changeScoreBy(250)
        for (let index = 0; index < 6; index++) {
            dropGem(boss.x + randint(-12, 12), boss.y + randint(-12, 12))
        }
    }
})
// --- Helper Functions ---
function updateXPBar () {
    xpBarImg.fill(1)
    fillWidth = Math.min(158, Math.floor(xp / xpNeeded * 158))
    if (fillWidth > 0) {
        xpBarImg.fillRect(1, 1, fillWidth, 3, 7)
    }
}
function fireBullet (vx: number, vy: number) {
    b = sprites.createProjectileFromSprite(bulletImg, playerSprite, vx, vy)
    b.setFlag(SpriteFlag.AutoDestroy, true)
}
controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
    if (choosingUpgrade) {
        menuIndex = (menuIndex + 1) % 3
        drawUpgradeMenu()
    }
})
info.onLifeZero(function () {
    game.gameOver(false)
    music.play(music.createSong(hex`0096000408060302001c000c960064006d019001000478002c010000640032000000000a06000506008000a000010c03001c0001dc00690000045e01000400000000000000000000056400010400033100100020000224182000300002201430004100021d11500060000225196000700002a19570008000021e128000a000021d1106001c00010a006400f401640000040000000000000000000000000000000002d00000000800022c300800100002252910001800022c301800200002252920002800022c302800300002252930003800022c30380040000225294000480002313548005000022a2e5000580002313558006000022a2e6000680003313c3568007000022aad7000780002303a78007e00032aad3680009e000525292c30359e009f000224b49f00a10002a333a100a2000222b2a200a30002a131a300a500022030a500a600029fafa600a700021e2ea800a900021dada900aa00029c2caa00ac00021babac00ad00029a2aad00ae000219290250037f7f487f437f7f063b3d3e3b4d3f4f365836432d4f34465b4d5334344343413a344343413a`), music.PlaybackMode.UntilDone)
    game.setGameOverMessage(true, "SKILL ISSUE")
})
function drawUpgradeMenu () {
    menuImg.fill(15)
    menuImg.drawRect(0, 0, 144, 84, 5)
    menuImg.print("LEVEL " + level + " - PICK ONE:", 10, 8, 5)
for (let i = 0; i <= 2; i++) {
        yPos = 24 + i * 18
        if (i == menuIndex) {
            menuImg.fillRect(6, yPos - 2, 132, 13, 7)
            menuImg.print("> " + menuChoices[i], 10, yPos, 15)
        } else {
            menuImg.print("  " + menuChoices[i], 10, yPos, 1)
        }
    }
    menuImg.print("UP/DOWN + A TO PICK", 14, 73, 9)
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.EnemyShot, function (player2, shot) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(shot)
    info.changeLifeBy(-1)
})
function dropGem (x: number, y: number) {
    gem = sprites.create(gemImg, SpriteKind.XPGem)
    gem.setPosition(x, y)
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (player2, enemy) {
    if (choosingUpgrade) {
        return
    }
    sprites.destroy(enemy)
    info.changeLifeBy(-1)
})
let enemy: Sprite = null
let count = 0
let baseAngle = 0
let shot: Sprite = null
let angle = 0
let targetAngle = 0
let dBoss = 0
let closestTarget: Sprite = null
let d = 0
let minDist = 0
let dist = 0
let dy = 0
let dx = 0
let angle2 = 0
let spacing = 0
let orbitAngle = 0
let aimX = 0
let mag = 0
let gem: Sprite = null
let b: Sprite = null
let fillWidth = 0
let waveInLevel = 0
let xp = 0
let orbitSprites: Sprite[] = []
let newOrbit: Sprite = null
let menuSprite: Sprite = null
let idx = 0
let hasRearShot = false
let orbitCount = 0
let pool: string[] = []
let menuIndex = 0
let choosingUpgrade = false
let bossSprite: Sprite = null
let bossHp = 0
let bossActive = false
let xpBarImg: Image = null
let playerSprite: Sprite = null
let gemImg: Image = null
let orbitImg: Image = null
let bulletImg: Image = null
let bossImg: Image = null
let playerSpeed = 0
let bulletDamage = 0
let spreadLevel = 0
let xpNeeded = 0
let menuChoices: string[] = []
let level = 0
let menuImg: Image = null
let yPos = 0
let isDasher = false
// --- Game State & Upgrade Variables ---
level = 1
xpNeeded = 40
let aimY = -1
spreadLevel = 1
let bulletSpeed = 170
bulletDamage = 1
playerSpeed = 100
let xpMagnetRange = 20
// --- Plain Black Background & Audio ---
scene.setBackgroundColor(15)
music.setVolume(90)
// --- Static Pixel Art Sprites (No Animations) ---
let survivorImg = assets.image`Dax`
let chaserImg = img`
    . . . . 7 7 7 7 7 7 . . . . 
    . . 2 1 2 7 7 7 7 1 2 2 . . 
    . 2 2 5 5 1 7 7 2 5 5 1 2 . 
    . 2 1 5 6 2 2 2 1 6 5 2 2 . 
    . 2 2 2 1 2 2 2 2 2 1 2 2 . 
    . . 2 2 2 2 2 2 2 2 2 2 . . 
    . . . 2 2 2 f f 2 2 2 . . . 
    . . . . 2 2 . . 2 2 . . . . 
    `
let dasherImg = img`
    . . . a 2 a a 2 a . . . 
    . . a 2 5 2 2 5 2 a . . 
    . a a a 2 a a 2 a a a . 
    5 a 2 1 1 1 5 1 1 2 a a 
    5 5 a 2 a 2 5 5 2 a a . 
    . 5 5 5 . . . 5 5 5 . . 
    `
bossImg = img`
    . . . . 2 2 2 2 2 2 2 2 2 2 2 2 . . . . 
    . . 2 2 4 4 4 4 4 4 4 4 4 4 4 4 2 2 . . 
    . 2 4 4 2 2 2 2 2 2 2 2 2 2 2 2 4 4 2 . 
    2 4 d 1 d 1 1 1 1 d 1 1 d 1 d 1 d 4 2 2 
    2 4 1 d 1 d 1 1 d 1 1 d 1 d 1 d 1 4 2 2 
    2 4 1 1 d d d d d d d d d d d 1 1 4 2 2 
    2 4 2 2 f 2 2 2 2 2 2 2 2 2 f 2 2 4 2 2 
    2 4 2 2 f f 2 2 2 2 2 2 2 f f 2 2 4 2 2 
    . 2 4 2 2 f f 2 f 2 f 2 f f 2 2 4 2 . . 
    . . 2 4 4 2 2 f 2 f 2 f 2 4 4 2 . . . . 
    . . . . 2 2 4 4 2 2 4 4 2 2 . . . . . . 
    `
bulletImg = img`
    . 5 5 . 
    5 1 1 5 
    5 1 1 5 
    . 5 5 . 
    `
let enemyShotImg = img`
    . b 2 . 
    2 d 4 b 
    b 4 d 2 
    . 2 b . 
    `
orbitImg = img`
    . 9 6 . 
    8 8 6 9 
    9 6 8 8 
    . 6 9 . 
    `
gemImg = img`
    . . 7 . . 
    . 7 1 7 . 
    7 a 9 a 7 
    . 7 1 7 . 
    . . 7 . . 
    `
// --- Initialize Game ---
playerSprite = sprites.create(survivorImg, SpriteKind.Player)
playerSprite.setStayInScreen(true)
controller.moveSprite(playerSprite, playerSpeed, playerSpeed)
info.setLife(5)
info.setScore(0)
// Create HUD XP Bar at bottom of screen
xpBarImg = image.create(160, 5)
let xpBarSprite = sprites.create(xpBarImg, SpriteKind.Food)
xpBarSprite.setFlag(SpriteFlag.Ghost, true)
xpBarSprite.setPosition(80, 117)
updateXPBar()
// --- Per-Frame Updates ---
game.onUpdate(function () {
    if (choosingUpgrade) {
        return
    }
    // Update Aim Direction
    if (playerSprite.vx != 0 || playerSprite.vy != 0) {
        mag = Math.sqrt(playerSprite.vx * playerSprite.vx + playerSprite.vy * playerSprite.vy)
        aimX = playerSprite.vx / mag
        aimY = playerSprite.vy / mag
    }
    // Update Multiple Orbit Shields
    if (orbitCount > 0) {
        orbitAngle += 0.12
        spacing = Math.PI * 2 / orbitCount
        for (let k = 0; k <= orbitSprites.length - 1; k++) {
            angle2 = orbitAngle + k * spacing
            orbitSprites[k].setPosition(playerSprite.x + Math.cos(angle2) * 24, playerSprite.y + Math.sin(angle2) * 24)
        }
    }
    // XP Gem Magnet Pull
    for (let gem2 of sprites.allOfKind(SpriteKind.XPGem)) {
        dx = playerSprite.x - gem2.x
        dy = playerSprite.y - gem2.y
        dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < xpMagnetRange && dist > 0) {
            gem2.x += dx / dist * 2.5
            gem2.y += dy / dist * 2.5
        }
    }
    // Heat-Seeking Bullets
    for (let proj of sprites.allOfKind(SpriteKind.Projectile)) {
        minDist = 9999
        for (let enemy2 of sprites.allOfKind(SpriteKind.Enemy)) {
            d = Math.sqrt((enemy2.x - proj.x) ** 2 + (enemy2.y - proj.y) ** 2)
            if (d < minDist) {
                minDist = d
                closestTarget = enemy2
            }
        }
        if (bossActive && bossSprite) {
            dBoss = Math.sqrt((bossSprite.x - proj.x) ** 2 + (bossSprite.y - proj.y) ** 2)
            if (dBoss < minDist) {
                minDist = dBoss
                closestTarget = bossSprite
            }
        }
        if (closestTarget) {
            targetAngle = Math.atan2(closestTarget.y - proj.y, closestTarget.x - proj.x)
            proj.vx = Math.cos(targetAngle) * bulletSpeed
            proj.vy = Math.sin(targetAngle) * bulletSpeed
        }
    }
})
// --- Boss Attack Loop ---
game.onUpdateInterval(1600, function () {
    if (choosingUpgrade) {
        return
    }
    if (bossActive && bossSprite) {
        angle = Math.atan2(playerSprite.y - bossSprite.y, playerSprite.x - bossSprite.x)
        shot = sprites.create(enemyShotImg, SpriteKind.EnemyShot)
        shot.setPosition(bossSprite.x, bossSprite.y)
        shot.setVelocity(Math.cos(angle) * 85, Math.sin(angle) * 85)
        shot.setFlag(SpriteFlag.AutoDestroy, true)
    }
})
// --- Tokyo Drift–Style Loop ---
forever(function () {
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.playTone(494, music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.playTone(622, music.beat(BeatFraction.Quarter))
    music.playTone(554, music.beat(BeatFraction.Quarter))
    music.playTone(494, music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.rest(music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Quarter))
    music.playTone(494, music.beat(BeatFraction.Quarter))
    music.playTone(554, music.beat(BeatFraction.Quarter))
    music.playTone(622, music.beat(BeatFraction.Quarter))
    music.playTone(698, music.beat(BeatFraction.Quarter))
    music.playTone(622, music.beat(BeatFraction.Quarter))
    music.playTone(554, music.beat(BeatFraction.Quarter))
    music.playTone(494, music.beat(BeatFraction.Quarter))
    music.playTone(466, music.beat(BeatFraction.Half))
    music.playTone(233, music.beat(BeatFraction.Half))
})
// --- Player Shooting Loop ---
game.onUpdateInterval(380, function () {
    if (choosingUpgrade) {
        return
    }
    baseAngle = Math.atan2(aimY, aimX)
    fireBullet(Math.cos(baseAngle) * bulletSpeed, Math.sin(baseAngle) * bulletSpeed)
    if (spreadLevel >= 2) {
        fireBullet(Math.cos(baseAngle + 0.25) * bulletSpeed, Math.sin(baseAngle + 0.25) * bulletSpeed)
        fireBullet(Math.cos(baseAngle - 0.25) * bulletSpeed, Math.sin(baseAngle - 0.25) * bulletSpeed)
    }
    if (spreadLevel >= 3) {
        fireBullet(Math.cos(baseAngle + 0.5) * bulletSpeed, Math.sin(baseAngle + 0.5) * bulletSpeed)
        fireBullet(Math.cos(baseAngle - 0.5) * bulletSpeed, Math.sin(baseAngle - 0.5) * bulletSpeed)
    }
    if (hasRearShot) {
        fireBullet((0 - aimX) * bulletSpeed, (0 - aimY) * bulletSpeed)
    }
})
// --- Enemy Spawning Loop ---
game.onUpdateInterval(1200, function () {
    if (choosingUpgrade) {
        return
    }
    waveInLevel += 1
    count = 1 + Math.floor(level / 2)
    for (let index = 0; index < count; index++) {
        isDasher = level >= 2 && Math.percentChance(35)
        enemy = sprites.create(isDasher ? dasherImg : chaserImg, SpriteKind.Enemy)
        if (Math.percentChance(50)) {
            enemy.setPosition(Math.pickRandom([0, scene.screenWidth()]), randint(0, scene.screenHeight()))
        } else {
            enemy.setPosition(randint(0, scene.screenWidth()), Math.pickRandom([0, scene.screenHeight()]))
        }
        enemy.follow(playerSprite, isDasher ? 75 : 40 + level * 2)
    }
})
