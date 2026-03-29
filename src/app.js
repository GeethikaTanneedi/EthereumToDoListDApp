App = {
  loading: false,
  contracts: {},

  load: async () => {
    await App.loadWeb3()
    await App.loadAccount()
    await App.loadContract()
    await App.render()
  },

  loadWeb3: async () => {
    if (window.ethereum) {
      App.web3Provider = window.ethereum
      try {
        await window.ethereum.request({ method: 'eth_requestAccounts' })
      } catch (error) {
        console.error("User denied account access")
      }
    } else if (window.web3) {
      App.web3Provider = window.web3.currentProvider
    } else {
      App.web3Provider = new Web3.providers.HttpProvider('http://localhost:8545')
    }
    web3 = new Web3(App.web3Provider)
  },

  loadAccount: async () => {
    const accounts = await web3.eth.getAccounts()
    App.account = accounts[0]
    console.log("Account loaded:", App.account)
  },

  loadContract: async () => {
    try {
      // Load the contract artifact
      const todoList = await $.getJSON('TodoList.json')
      
      // Get the network ID from your Ganache (use the one from migration output)
      const networkId = '1772165470425'
      
      // Get the contract address
      const contractAddress = todoList.networks[networkId].address
      console.log("Contract address:", contractAddress)
      
      // Create a new contract instance using web3.eth.Contract
      App.todoList = new web3.eth.Contract(todoList.abi, contractAddress)
      
      console.log("Contract loaded successfully!")
      
      // Test if we can get taskCount
      const count = await App.todoList.methods.taskCount().call()
      console.log("Task count:", count)
    } catch (error) {
      console.error("Error loading contract:", error)
    }
  },

  render: async () => {
    if (App.loading) return
    App.setLoading(true)
    $('#account').html(App.account)
    await App.renderTasks()
    App.setLoading(false)
  },

  renderTasks: async () => {
    try {
      // Clear existing tasks
      $('#taskList').empty()
      $('#completedTaskList').empty()
      
      // Load the total task count from the blockchain
      const taskCount = await App.todoList.methods.taskCount().call()
      const taskCountNumber = parseInt(taskCount)
      
      console.log("Task count:", taskCountNumber)
      
      const $taskTemplate = $('.taskTemplate')

      // Render out each task with a new task template
      for (var i = 1; i <= taskCountNumber; i++) {
        // Fetch the task data from the blockchain
        const task = await App.todoList.methods.tasks(i).call()
        const taskId = task.id
        const taskContent = task.content
        const taskCompleted = task.completed

        console.log(`Task ${taskId}:`, taskContent, taskCompleted)

        // Create the html for the task
        const $newTaskTemplate = $taskTemplate.clone()
        $newTaskTemplate.find('.content').html(taskContent)
        $newTaskTemplate.find('input')
                        .prop('name', taskId)
                        .prop('checked', taskCompleted)
                        .on('click', App.toggleCompleted)

        // Put the task in the correct list
        if (taskCompleted) {
          $('#completedTaskList').append($newTaskTemplate)
        } else {
          $('#taskList').append($newTaskTemplate)
        }

        // Show the task
        $newTaskTemplate.show()
      }
    } catch (error) {
      console.error("Error rendering tasks:", error)
    }
  },

  createTask: async () => {
    App.setLoading(true)
    const content = $('#newTask').val()
    try {
      await App.todoList.methods.createTask(content).send({ from: App.account })
      window.location.reload()
    } catch (error) {
      console.error("Error creating task:", error)
      App.setLoading(false)
    }
  },

  toggleCompleted: async (e) => {
    App.setLoading(true)
    const taskId = e.target.name
    try {
      await App.todoList.methods.toggleCompleted(taskId).send({ from: App.account })
      window.location.reload()
    } catch (error) {
      console.error("Error toggling task:", error)
      App.setLoading(false)
    }
  },

  setLoading: (boolean) => {
    App.loading = boolean
    const loader = $('#loader')
    const content = $('#content')
    if (boolean) {
      loader.show()
      content.hide()
    } else {
      loader.hide()
      content.show()
    }
  }
}

$(() => {
  $(window).load(() => {
    App.load()
  })
})