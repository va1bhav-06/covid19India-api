const express = require('express')
const path = require('path')
const sqlite3 = require('sqlite3')
const {open} = require('sqlite')

const dbPath = path.join(__dirname, 'covid19India.db')
const app = express()

app.use(express.json())

let db = null
const initilizeDBToServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is started!')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initilizeDBToServer()

function covertCaseState(obj) {
  return {
    stateId: obj.state_id,
    stateName: obj.state_name,
    population: obj.population,
  }
}

function covertCaseDistrict(districtObj) {
  return {
    districtId: districtObj.district_id,
    districtName: districtObj.district_name,
    stateId: districtObj.state_id,
    cases: districtObj.cases,
    cured: districtObj.cured,
    active: districtObj.active,
    deaths: districtObj.deaths,
  }
}

//GET Api
app.get('/states/', async (request, response) => {
  const getAllQuery = `
        SELECT 
            * 
        FROM    
            state;
    `
  const covidArr = await db.all(getAllQuery)
  response.send(covidArr.map(obj => covertCaseState(obj)))
})

app.get('/states/:stateId', async (request, response) => {
  const {stateId} = request.params
  const getStateQuery = `
    SELECT 
      *
    FROM 
      state 
    WHERE 
      state_id = ${stateId};
  `
  const getState = await db.get(getStateQuery)
  response.send(covertCaseState(getState))
})

//POST ditricts Api
app.post('/districts/', async (request, response) => {
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const addDistrictQuery = `
    INSERT INTO
    district(district_name, state_id, cases, cured, active, deaths)
    VALUES(
      '${districtName}',
      ${stateId},
      ${cases},
      ${cured},
      ${active},
      ${deaths}
    )
  `
  await db.run(addDistrictQuery)
  response.send('District Successfully Added')
})

//GET district Api
app.get('/districts/:districtId', async (request, response) => {
  const {districtId} = request.params
  const getDistrictQuery = `
    SELECT 
      *
    FROM 
      district 
    WHERE 
      district_id = ${districtId};
  `
  const districtObj = await db.get(getDistrictQuery)
  response.send(covertCaseDistrict(districtObj))
})

//DELETE district Api
app.delete('/districts/:districtId', async (request, response) => {
  const {districtId} = request.params
  const deleteDistrictQuery = `
    DELETE 
    FROM  district 
    WHERE
      district_id = ${districtId};
  `
  await db.run(deleteDistrictQuery)
  response.send('District Removed')
})

//UPDATE district Api
app.put('/districts/:districtId', async (request, response) => {
  const {districtId} = request.params
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const updateDistrictQuery = `
    UPDATE district 
    SET "district_name" = "${districtName}",
    "state_id" = ${stateId},
    "cases" = ${cases},
    "cured" = ${cured},
    "active" = ${active},
    "deaths" = ${deaths}
    WHERE 
      district_id = ${districtId};
  `
  await db.run(updateDistrictQuery)
  response.send('District Details Updated')
})

//GET statistics Api
app.get('/states/:stateId/stats', async (request, response) => {
  const {stateId} = request.params
  const getStatsQuery = `
    SELECT 
      SUM(cases) AS totalCases,
      SUM(cured) AS totalCured,
      SUM(active) AS totalActive,
      SUM(deaths) AS totalDeaths
    FROM 
      district
    GROUP BY 
      state_id 
    HAVING 
      state_id = ${stateId};
  `
  response.send(await db.get(getStatsQuery))
})

//GET districtDetails Api
app.get('/districts/:districtId/details', async (request, response) => {
  const {districtId} = request.params
  const getDistrictDetailsQuery = `
    SELECT 
      state.state_name AS stateName
    FROM 
      district INNER JOIN state
      ON district.state_id = state.state_id
    WHERE 
      district_id = ${districtId};
  `
  response.send(await db.get(getDistrictDetailsQuery))
})

module.exports = app
