'use strict'
/**************************************************************************
Cellular Automata Simulator © 2013 by open768
is licensed under Attribution-NonCommercial-ShareAlike 4.0 International.
To view a copy of this license, visit http://creativecommons.org/licenses/by-nc-sa/4.0/
contact: https://github.com/open768/

For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk

USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED

**************************************************************************/

/**
 * @typedef {{row: number, col: number}} MousePos
 */

// %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
// %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
class cCACanvas extends HTMLElement {
	static _nextId = 1
	// #################################################################
	// # Definition
	// #################################################################
	CELL_LOAD_DELAY = 50 // milliseconds - fudge factor to delay next grid cycle
	/** @type {cCAGrid} */ grid = null
	/** @type {HTMLCanvasElement|null} */ _canvas = null
	cells_to_draw = 0
	cells_drawn = 0
	mouse = {
		X: 0,
		Y: 0,
		has_events: false,
		is_down: false
	}

	/** @type {MousePos} */
	last_mouse_pos = {
		row: -1,
		col: -1
	}

	mouse_events_set = false
	color_mode = CA_RENDERING_MODES.standard.id

	// #################################################################
	// # Constructor
	// #################################################################`
	/**
	 * @param {object} poEvent
	 */
	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.options = {
			base_name: this.getAttribute('base-name'),
			cols: Number(this.getAttribute('cols')) || 100,
			rows: Number(this.getAttribute('rows')) || 100,
			cell_size: Number(this.getAttribute('cell-size')) || 5,
			interactive: this.getAttribute('interactive') !== 'false'
		}
		if (!this.options.base_name)
			throw new Error('name must be provided')

		if (!this.id)
			this.id = `ca-canvas-${cCACanvas._nextId++}`
		this.classList.add(
			'border',
			'rounded',
			'bg-body-tertiary',
			'p-2',
			'CACanvas'
		)

		// subscribe to CAEvents (see #set_grid for subscribing to grid events)

		cCAActionEvent.subscribe(
			//@ts-expect-error
			this.options.base_name,
			[cCAActionEvent.actions.ready, cCAActionEvent.notify.import_grid],
			//@ts-expect-error
			poEvent => this._onActionEvent(poEvent)
		)
		cCAGridEvent.subscribe(
			//@ts-expect-error
			this.options.base_name,
			[cCAGridEvent.notify.done, cCAGridEvent.notify.clear, cCAGridEvent.notify.nochange, cCAGridEvent.notify.repeatPattern],
			//@ts-expect-error
			poEvent => this._onGridEvent(poEvent)
		)
		cCACanvasEvent.subscribe(
			this.options.base_name,
			[cCACanvasEvent.actions.set_color_mode],
			poEvent => this._onCanvasEvent(poEvent)
		)
	}

	// #################################################################
	// # events
	// #################################################################`
	/**
	 *
	 * @param {cBaseEvent} poEvent
	 */
	_onCanvasEvent (poEvent) {
		cDebug.enter()
		switch (poEvent.action){
			case cCACanvasEvent.actions.set_color_mode:
				cDebug.write(`setting color mode to ${poEvent.data}` )
				this.color_mode = poEvent.data
				if (this.grid && this._canvas)
					this._drawFullGrid()
				break
		}

		cDebug.leave()
	}

	/**
	 *
	 * @param {cBaseEvent} poEvent
	 */
	async _onGridEvent (poEvent) {
		const oOptions = this.options
		switch (poEvent.action) {
			case cCAGridEvent.notify.done:
				this._on_grid_done(poEvent.data)
				break

			case cCAGridEvent.notify.clear:
				this._on_grid_clear()
				break

			case cCAGridEvent.notify.nochange:
				/** @type {object} */ var oData = poEvent.data
				//@ts-expect-error
				if (oData == null || !oData.from_canvas)
					alert('no change detected in grid')
				break

			case cCAGridEvent.notify.repeatPattern:
				alert('repeat pattern seen')
				cCAGridEvent.fire_event(
					oOptions.base_name,
					//@ts-expect-error
					cCAGridEvent.actions.nochange,
					{
						from_canvas: true
					}
				)
				break
		}
	}

	//* ***************************************************************
	/**
	 *
	 * @param {cBaseEvent} poEvent
	 */
	async _onActionEvent (poEvent) {
		const oOptions = this.options

		cDebug.enter()
		switch (poEvent.action) {
			case cCAActionEvent.notify.import_grid:
				if (this._canvas == null)
					throw new Error('canvas not initialised yet')

				/** @type {cCAGrid} */ var oNewGrid = poEvent.data
				this._set_grid(oNewGrid)

				// clear the canvas
				this._on_grid_clear()

				// trigger a redraw of the grid
				cCAActionEvent.fire_event(
					oOptions.base_name,
					cCAActionEvent.actions.force_grid_redraw
				)

				// inform subscribers
				cCARuleEvent.fire_event(
					oOptions.base_name,
					cCARuleEvent.actions.update_rule,
					oNewGrid.get_rule()
				)
				break

			case cCAActionEvent.actions.ready:
				// associate a CA grid with the widget
				var oGrid = new cCAGrid(
					oOptions.base_name,
					oOptions.rows,
					oOptions.cols
				)
				this._set_grid(oGrid)
				// put something in the widget
				this._initCanvas()
				if (!this.mouse_events_set) {
					// only set #mouse event handler once
					this.addEventListener(
						'mouseup',
						() => this._onMouseUp()
					)
					this.addEventListener(
						'mousemove',
						event => this._onMouseMove(event)
					)
					this.addEventListener(
						'mousedown',
						event => this._onMouseDown(event)
					)
					this.mouse_events_set = true
				}

				break
		}

		cDebug.leave()
	}

	//* ***************************************************************
	_count_drawn_cells () {
		// update the count of cells drawn
		this.cells_drawn++
		if (!this.cells_to_draw)
			throw new Error('cells_to_draw count not set')

		// when all cells have been drawn, let the grid know that the cells have been consumed
		if (this.cells_drawn > this.cells_to_draw)
			throw new Error('drawn more cells than expected')
		if (this.cells_drawn == this.cells_to_draw)
		// let the grid know that the canvas completed #drawing

			setTimeout(
				// canvas needs to yield to allow image to be drawn
				() => this._notify_cells_consumed(),
				this.CELL_LOAD_DELAY // fudge factor to delay next grid cycle
			)

	}

	//* ***************************************************************
	_notify_cells_consumed () {
		const oOptions = this.options
		cCAGridEvent.fire_event(
			oOptions.base_name,
			cCAGridEvent.notify.changedCellsConsumed,
			this.constructor.name
		)
	}

	//* ***************************************************************
	/** @param {MouseEvent} poEvent */
	_onMouseDown (poEvent) {
		if (!this.grid)
			return

		if (!this.options.interactive)
			return

		this.mouse.is_down = true
		this._set_one_cell(poEvent)
	}

	//* ***************************************************************
	/** @param {MouseEvent} poEvent */
	_onMouseMove (poEvent) {
		if (!this.options.interactive)
			return

		if (!this.grid)
			return

		if (!this.mouse.is_down)
			return

		this._set_one_cell(poEvent)
	}

	//* ***************************************************************
	_onMouseUp () {
		this.mouse.is_down = false
	}

	// #################################################################
	// # privates
	// #################################################################`
	/**
	 *
	 * @param {MouseEvent} poEvent
	 * @returns
	 */
	_set_one_cell (poEvent) {
		if (this.grid.is_running())
			return

		const oRC = this._get_cell_rc_from_event(
			poEvent,
			true
		)
		if (oRC) {
			const oChangedCell = new cCAGridCell(
				oRC.row,
				oRC.col,
				1
			)
			cCAGridEvent.fire_event(
				this.options.base_name,
				cCAGridEvent.actions.set_cell,
				oChangedCell
			)
		}
	}

	//* ***************************************************************
	/**
	 *
	 * @param {MouseEvent} poEvent
	 * @param {boolean} pbChangedOnly
	 * @returns {MousePos|null}
	 */
	_get_cell_rc_from_event (poEvent, pbChangedOnly) {
		const oOptions = this.options
		const oCanvas = this._canvas
		const oBounds = oCanvas.getBoundingClientRect()
		if (oBounds.width <= 0 || oBounds.height <= 0)
			return null

		// Measure from the canvas itself, accounting for its displayed scale.
		const X = (poEvent.clientX - oBounds.left) * oCanvas.width / oBounds.width
		const Y = (poEvent.clientY - oBounds.top) * oCanvas.height / oBounds.height
		if (X < 0 || Y < 0 || X >= oCanvas.width || Y >= oCanvas.height)
			return null

		const ir = Math.floor(Y / oOptions.cell_size) + 1
		const ic = Math.floor(X / oOptions.cell_size) + 1

		let oRC = null
		if (ir != this.last_mouse_pos.row || ic != this.last_mouse_pos.col) {
			this.last_mouse_pos.row = ir
			this.last_mouse_pos.col = ic
			oRC = this.last_mouse_pos
		} else if (!pbChangedOnly)
			oRC = this.last_mouse_pos

		return oRC
	}

	//* ***************************************************************
	/**
	 * @param {cCARunData} poData
	 * @returns {void}
	 */
	_on_grid_done (poData) {
		cDebug.enter()

		this._drawGrid(poData.changed_cells) // draw the changed cells

		// tell consumers about status
		cCACanvasEvent.fire_event(
			this.options.base_name,
			cCACanvasEvent.actions.grid_status,
			poData
		)

		cDebug.leave()
	}

	//* ***************************************************************
	_on_grid_clear () {
		cDebug.enter()

		if (this._canvas) {
			const context = this._canvas.getContext('2d')
			context.clearRect(
				0,
				0,
				this._canvas.width,
				this._canvas.height
			)
		}

		cDebug.leave()
	}

	//* ***************************************************************
	/**
	 *
	 * @param {cCAGrid} poGrid
	 */
	_set_grid (poGrid) {
		if (this.grid !== null) {
			this.grid.unsubscribe()
			this.grid = null
		}

		this.grid = poGrid

		// publish grid details to anyone interested - eg to export grid data, or start/stop the grid
		cCACanvasEvent.fire_event(
			this.options.base_name,
			cCACanvasEvent.actions.set_grid,
			poGrid
		)
	}

	//* ***************************************************************
	_initCanvas () {
		cDebug.enter()
		const oOptions = this.options

		// create the html5 canvas to draw on
		const oCanvas = document.createElement('canvas')
		oCanvas.width = oOptions.cols * oOptions.cell_size
		oCanvas.height = oOptions.rows * oOptions.cell_size
		this.replaceChildren(oCanvas)
		this._canvas = oCanvas

		// initialise the grid
		cCAActionEvent.fire_event(
			oOptions.base_name,
			cCAActionEvent.actions.grid_init,
			GRID_INIT_TYPES.block.id
		)
		cDebug.leave()
	}

	//* ***************************************************************
	/**
	 * draws the grid
	 * @param {Array} paChangedCells
	 */
	_drawGrid (paChangedCells) {
		cDebug.enter()

		this.cells_drawn = 0

		let oCell
		if (!paChangedCells)
			throw new Error('null changed cells')

		if (paChangedCells.length == 0) {
			cDebug.warn('no changed cells - nothing to draw')
			return
		}

		this.cells_to_draw = paChangedCells.length

		for (let i = 0; i < paChangedCells.length; i++) {
			oCell = paChangedCells[i]
			this._draw_cell(oCell)
		}

		cDebug.leave()
	}

	//* ***************************************************************
	_drawFullGrid () {
		cDebug.enter()
		const oGrid = this.grid

		this.cells_to_draw = oGrid.rows * oGrid.cols
		this.cells_drawn = 0

		for (let ir = 1; ir <= oGrid.rows; ir++)
			for (let ic = 1; ic <= oGrid.cols; ic++) {
				const oCell = oGrid.getCell(
					ir,
					ic
				)
				this._draw_cell(oCell)
			}

		cDebug.leave()
	}

	//* ***************************************************************
	/**
	 *
	 * @param {cCACell} poCell
	 */
	_draw_cell (poCell) {
		const oCanvas = this._canvas
		const oOptions = this.options

		// -----------------coords of cell
		let iRow, iCol
		iRow = poCell.data.get(CELL_DATA_KEYS.row)
		iCol = poCell.data.get(CELL_DATA_KEYS.col)
		const iy = (iRow - 1) * oOptions.cell_size
		const ix = (iCol - 1) * oOptions.cell_size

		// ------------------draw
		let sFill = '#fff'
		if (poCell.value != 0)
			switch (this.color_mode) {
				case CA_RENDERING_MODES.neighbourhood_gray.id:
					const iNeighbourhood = poCell.get8Bitmap()
					const iGray = Math.round(255 * (CACONSTS.MAX_INPUTS - iNeighbourhood) / CACONSTS.MAX_INPUTS)
					sFill = `rgb(${iGray}, ${iGray}, ${iGray})`
					break

				case CA_RENDERING_MODES.standard.id:
					sFill = '#000'
					break

				case CA_RENDERING_MODES.bitcount.id:
					const iBitmap = poCell.get8Bitmap()
					const iBitCount = cBitmap.count1s(iBitmap)
					const iBitGray = Math.round(255 * (9 - iBitCount) / 9)
					sFill = `rgb(${iBitGray}, ${iBitGray}, ${iBitGray})`
					break

				default:	//unknown colour mode
					sFill = '#f00' //red
					break
			}

		const context = oCanvas.getContext('2d')
		context.fillStyle = sFill
		context.fillRect(
			ix,
			iy,
			oOptions.cell_size,
			oOptions.cell_size
		)
		this._count_drawn_cells()
	}
}

customElements.define(
	'ca-canvas',
	cCACanvas
)
