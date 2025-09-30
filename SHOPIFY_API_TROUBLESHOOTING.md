# Shopify API "Unidentified customer" Error - Troubleshooting Guide

## 🚨 Error Analysis

The error `"Unidentified customer"` from Shopify's `customerAccessTokenCreate` mutation means the email/password combination you're trying to use doesn't exist in your Shopify store.

## 🔍 Common Causes & Solutions

### 1. **Customer Doesn't Exist**
**Problem**: The email address you're trying to log in with hasn't been registered in your Shopify store.

**Solutions**:
- **Option A**: Register the customer first using the `customerCreate` mutation
- **Option B**: Create the customer manually in your Shopify admin panel
- **Option C**: Use an existing customer's credentials

### 2. **Wrong Email/Password**
**Problem**: The credentials are incorrect.

**Solutions**:
- Verify the email address is correct
- Check if the password is correct
- Try resetting the password in Shopify admin

### 3. **Store Configuration Issues**
**Problem**: Wrong store domain or access token.

**Solutions**:
- Verify `VITE_SHOPIFY_STORE_DOMAIN` is correct
- Verify `VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN` is valid
- Check if the Storefront API is enabled

### 4. **Customer Account Status**
**Problem**: Customer account might be disabled or have restrictions.

**Solutions**:
- Check customer status in Shopify admin
- Ensure customer account is active
- Verify no account restrictions are in place

## 🛠️ Quick Fixes

### Fix 1: Add Customer Registration Flow

Add a registration option to your auth modal:

```typescript
// In your AuthModal component
const handleRegister = async (userData) => {
  try {
    const customer = await shopifyAuthService.register(userData);
    console.log('Customer registered:', customer);
    // Then automatically log them in
    await handleLogin({ email: userData.email, password: userData.password });
  } catch (error) {
    console.error('Registration failed:', error);
  }
};
```

### Fix 2: Test with Existing Customer

Create a test customer in your Shopify admin:
1. Go to Shopify Admin → Customers
2. Click "Add customer"
3. Fill in email, password, and basic info
4. Use these credentials to test login

### Fix 3: Verify Environment Variables

Check your `.env` file has correct values:

```env
VITE_SHOPIFY_STORE_DOMAIN=your-actual-store.myshopify.com
VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN=your-actual-storefront-token
```

## 🧪 Testing Steps

### Step 1: Test Store Connection
```bash
# Test if your store is accessible
curl -X POST \
  https://your-store.myshopify.com/api/2025-07/graphql.json \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Storefront-Access-Token: your-token" \
  -d '{"query": "{ shop { name } }"}'
```

### Step 2: Test Customer Creation
```bash
# Test customer creation
curl -X POST \
  https://your-store.myshopify.com/api/2025-07/graphql.json \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Storefront-Access-Token: your-token" \
  -d '{
    "query": "mutation customerCreate($input: CustomerCreateInput!) { customerCreate(input: $input) { customer { id email } customerUserErrors { message } } }",
    "variables": {
      "input": {
        "email": "test@example.com",
        "password": "testpassword123",
        "firstName": "Test",
        "lastName": "User"
      }
    }
  }'
```

### Step 3: Test Customer Login
```bash
# Test customer login
curl -X POST \
  https://your-store.myshopify.com/api/2025-07/graphql.json \
  -H "Content-Type: application/json" \
  -H "X-Shopify-Storefront-Access-Token: your-token" \
  -d '{
    "query": "mutation customerAccessTokenCreate($input: CustomerAccessTokenCreateInput!) { customerAccessTokenCreate(input: $input) { customerAccessToken { accessToken } customerUserErrors { message } } }",
    "variables": {
      "input": {
        "email": "test@example.com",
        "password": "testpassword123"
      }
    }
  }'
```

## 🔧 Enhanced Error Handling

Update your Shopify auth service to provide better error messages:

```typescript
// In shopifyAuth.ts
async login(credentials: ShopifyLoginCredentials): Promise<string> {
  try {
    const variables = {
      input: {
        email: credentials.email,
        password: credentials.password,
      },
    };

    const data = await this.makeRequest(SHOPIFY_QUERIES.CUSTOMER_ACCESS_TOKEN_CREATE, variables);
    
    if (data.customerAccessTokenCreate.customerUserErrors.length > 0) {
      const error = data.customerAccessTokenCreate.customerUserErrors[0];
      
      // Provide more specific error messages
      if (error.message === "Unidentified customer") {
        throw new Error("No account found with this email address. Please register first or check your email.");
      } else if (error.message.includes("password")) {
        throw new Error("Incorrect password. Please try again.");
      } else {
        throw new Error(error.message);
      }
    }

    // ... rest of login logic
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
}
```

## 📋 Checklist

- [ ] Customer exists in Shopify store
- [ ] Email address is correct
- [ ] Password is correct
- [ ] Store domain is correct
- [ ] Storefront access token is valid
- [ ] Storefront API is enabled
- [ ] Customer account is active
- [ ] No account restrictions

## 🆘 Still Having Issues?

1. **Check Shopify Admin**: Verify the customer exists and is active
2. **Test with Shopify CLI**: Use Shopify's tools to test API calls
3. **Check Network Tab**: Look at the actual request/response in browser dev tools
4. **Verify Permissions**: Ensure your Storefront API token has customer access permissions

## 💡 Pro Tips

1. **Always register before login** in development
2. **Use test customers** with simple credentials
3. **Check Shopify's API documentation** for latest changes
4. **Enable debug logging** to see exact API calls being made
