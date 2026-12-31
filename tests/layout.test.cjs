const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const test = require('node:test')
const { chromium } = require('playwright')

const root = path.join(__dirname, '..')

test('status and activity share a row on narrow screens', async t => {
	const server = http.createServer((request, response) => {
		const filename = path.join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
		if (!filename.startsWith(root)) {
			response.writeHead(403).end()
			return
		}
		fs.readFile(filename, (error, data) => {
			if (error) {
				response.writeHead(404).end()
				return
			}
			response.writeHead(200)
			response.end(data)
		})
	})
	await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
	t.after(() => server.close())

	const browser = await chromium.launch({ headless: true })
	t.after(() => browser.close())
	const page = await browser.newPage({ viewport: { width: 700, height: 900 } })
	await page.goto(`http://127.0.0.1:${server.address().port}/index.html`)
	await page.waitForSelector('ca-controls-right > ca-chart .p-0')

	const layout = await page.evaluate(() => {
		const parent = document.querySelector('ca-controls-right')
		const status = parent.querySelector(':scope > ca-status').getBoundingClientRect()
		const chart = parent.querySelector(':scope > ca-chart').getBoundingClientRect()
		const controls = parent.querySelector(':scope > ca-remote-controls').getBoundingClientRect()
		return {
			display: getComputedStyle(parent).display,
			parentWidth: parent.getBoundingClientRect().width,
			statusTop: status.top,
			chartTop: chart.top,
			statusRight: status.right,
			chartLeft: chart.left,
			chartRight: chart.right,
			controlsTop: controls.top,
			controlsLeft: controls.left,
			controlsRight: controls.right
		}
	})

	assert.equal(layout.display, 'grid')
	assert.ok(Math.abs(layout.statusTop - layout.chartTop) < 2, 'Status and Activity should start on the same row')
	assert.ok(layout.statusRight <= layout.chartLeft, 'Activity should be in the second column')
	assert.ok(layout.parentWidth > 300, 'Controls column should use the available narrow-screen width')
	assert.ok(layout.chartRight <= 700, 'Activity should fit within the viewport')
	assert.ok(layout.controlsLeft <= layout.statusLeft, 'Controls should span from the first column')
	assert.ok(layout.controlsRight >= layout.chartRight, 'Controls should span both columns')
})
