    // Load Header
    fetch('../../layout/header/header.html')
      .then(response => {
        if (!response.ok) throw new Error('Header not found');
        return response.text();
      })
      .then(data => {
        const headerContainer = document.createElement('div');
        headerContainer.innerHTML = data;
        document.body.insertBefore(headerContainer.firstElementChild, document.querySelector('main'));
      })
      .catch(error => console.error('Error loading header:', error));



      
    // Load Footer
    fetch('../../layout/footer/footer.html')
      .then(response => {
        if (!response.ok) throw new Error('Footer not found');
        return response.text();
      })
      .then(data => {
        document.body.insertAdjacentHTML('beforeend', data);
      })
