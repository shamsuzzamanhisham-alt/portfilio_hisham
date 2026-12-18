export const github = 'https://github.com/shamsuzzamanhisham-alt'

export const projects = [
  {slug:'food-delivery', name:'Food Delivery',
   highlights:[
     ['From menu to checkout','Customers browse by category, adjust quantities in the cart and pay by card through Stripe or choose cash on delivery.'],
     ['Behind the counter','Staff manage menu photos and prices in the admin dashboard. When they update an order, the shopper can follow its status from the order history.']
   ], title:'Online Food Delivery', type:'Full-stack web app',detail:'Customers can search the menu by category, add dishes to a cart and see the total change as they go. The storefront and admin dashboard connect to a shared REST API.', tech:'React, Node.js, Express, MongoDB, Firebase, Stripe', repo:github+'/Online_Food_DeliVary'},
  {slug:'omniflow', name:'OmniFlow',
   highlights:[
     ['One board for the team','Tasks move between Backlog, In progress and Done. Each column shows what needs attention at that stage.'],
     ['Keeping views in sync','A WebSocket connection carries updates to open boards. MongoDB stores the task data for the next session.']
   ], title:'OmniFlow Collaborative Engine', type:'Full-stack web app', detail:'A shared task board where teammates can see work change in real time. The interface groups tasks by status, and WebSocket updates keep the board in sync across open browsers.', tech:'React, Node.js, MongoDB, Tailwind CSS, WebSocket'},
  {slug:'aura', name:'Aura',
   highlights:[
     ['Looking around a form','A change in camera angle reveals how the loops overlap. A spring eases the camera into its resting position when the viewer stops moving.'],
     ['Drawing the scene','Three.js manages the scene and camera. WebGL shaders control the appearance of the surface in the canvas.']
   ], title:'Aura Spatial Canvas', type:'Interactive 3D',detail:'A browser-based canvas for exploring procedural forms. Camera controls let the viewer move through the scene, while shaders and spring motion give the objects a sense of depth and weight.', tech:'Three.js, WebGL, JavaScript, HTML Canvas'},
  {slug:'pulse', name:'Pulse',
   highlights:[
     ['Signing in','OAuth 2.0 handles authorization. The client uses a token when it sends subsequent requests to the gateway.'],
     ['Managing traffic','The gateway checks request volume against shared limits. Distributing those checks lets multiple service instances apply the same policy.']
   ], title:'Pulse REST Gateway & Auth', type:'API platform',detail:'A gateway that handles sign-in and limits how often clients can call an API. It combines OAuth 2.0 and token-based authentication with a distributed rate limiter and a MongoDB cluster.',tech:'Node.js, Express, MongoDB, JWT, REST APIs'},
  {slug:'verve', name:'Verve',
   highlights:[
     ['From design to code','Shared tokens carry colors and spacing from Figma into Tailwind. React components use these values across layouts.'],
     ['Keyboard interaction','Each interactive component shows where keyboard focus sits. Changes in state remain visible while moving between controls.']
   ], title:'Verve Tactile Interface System', type:'Design system',detail:'A set of reusable components that brings Figma design tokens into React. Shared styles define how the controls look and move, with explicit focus states for keyboard navigation.',tech:'Figma, React, Tailwind CSS'}
]
