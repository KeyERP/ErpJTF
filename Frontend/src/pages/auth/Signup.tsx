import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, UserPlus, CheckCircle, Eye, EyeOff, Building2, Phone, MapPin, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { buildApiUrl } from '../../utils/api';

export default function Signup() {
    const navigate = useNavigate();
    const [userType, setUserType] = useState<'customer' | 'supplier'>('customer');
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        // Common fields
        address: '',
        mobile: '',
        // Customer specific
        customer_type_of_customer: 'Individual',
        // Supplier specific
        bizRegNo: '',
        contactPerson: '',
        business_organization_type: 'Sole Proprietorships',
        supplier_product_type: 'Metals & Metallurgy',
        supply_role: 'Agents',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [focusedField, setFocusedField] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(buildApiUrl('/api/auth/register'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: userType,
                    ...formData
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Registration failed');

            toast.success('Registration successful! Please login.');
            navigate('/login');
        } catch (err: any) {
            console.error('Registration error:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const passwordStrength = formData.password.length >= 8 ? 'strong' : formData.password.length >= 6 ? 'medium' : 'weak';

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 sm:px-6 lg:px-8 py-12">
            {/* Animated gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-indigo-900 dark:to-purple-900">
                <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
                <motion.div
                    animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="absolute top-0 -left-4 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 dark:opacity-10"
                />
                <motion.div
                    animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }}
                    transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                    className="absolute bottom-0 right-0 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 dark:opacity-10"
                />
            </div>

            {/* Signup card */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="relative max-w-2xl w-full"
            >
                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/50 p-8 sm:p-10">
                    <div className="flex justify-center mb-6">
                        <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                            <UserPlus className="w-8 h-8 text-white" />
                        </div>
                    </div>

                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-purple-400 dark:to-indigo-400 bg-clip-text text-transparent">
                            Join VIS ERP
                        </h2>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            Create an account to start managing your business
                        </p>
                    </div>

                    {/* Type Selector */}
                    <div className="flex gap-4 mb-8">
                        <button
                            type="button"
                            onClick={() => setUserType('customer')}
                            className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all flex items-center justify-center gap-2 font-semibold ${userType === 'customer'
                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                                : 'border-transparent bg-gray-100 dark:bg-gray-700 text-gray-500'
                                }`}
                        >
                            <User size={20} />
                            Register as Customer
                        </button>
                        <button
                            type="button"
                            onClick={() => setUserType('supplier')}
                            className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all flex items-center justify-center gap-2 font-semibold ${userType === 'supplier'
                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300'
                                : 'border-transparent bg-gray-100 dark:bg-gray-700 text-gray-500'
                                }`}
                        >
                            <Building2 size={20} />
                            Register as Supplier
                        </button>
                    </div>

                    <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" onSubmit={handleSubmit}>
                        {/* Name field */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {userType === 'customer' ? 'Customer Name' : 'Supplier Name'}
                            </label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <User size={18} />
                                </span>
                                <input
                                    name="name"
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder={userType === 'customer' ? 'Full Name' : 'Company Name'}
                                />
                            </div>
                        </div>

                        {/* Email field */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <Mail size={18} />
                                </span>
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder="email@example.com"
                                />
                            </div>
                        </div>

                        {/* Mobile field */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mobile Number</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <Phone size={18} />
                                </span>
                                <input
                                    name="mobile"
                                    type="text"
                                    required
                                    value={formData.mobile}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder="07xxxxxxxx"
                                />
                            </div>
                        </div>

                        {/* Address field */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 pt-2.5 flex items-start pointer-events-none text-gray-400">
                                    <MapPin size={18} />
                                </span>
                                <input
                                    name="address"
                                    type="text"
                                    required
                                    value={formData.address}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder="Address Line 1"
                                />
                            </div>
                        </div>

                        {/* Conditional Fields */}
                        {userType === 'customer' ? (
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Type</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                        <BadgeCheck size={18} />
                                    </span>
                                    <select
                                        name="customer_type_of_customer"
                                        value={formData.customer_type_of_customer}
                                        onChange={handleChange}
                                        className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm"
                                    >
                                        <option value="Individual" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Individual</option>
                                        <option value="Corporate" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Corporate</option>
                                        <option value="Partner" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Partner</option>
                                    </select>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Business Organization Type</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                            <Building2 size={18} />
                                        </span>
                                        <select
                                            name="business_organization_type"
                                            value={formData.business_organization_type}
                                            onChange={handleChange}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm"
                                        >
                                            <option value="Sole Proprietorships" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Sole Proprietorships</option>
                                            <option value="Partnerships" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Partnerships</option>
                                            <option value="Private Limited Companies (Pvt Ltd)" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Private Limited Companies (Pvt Ltd)</option>
                                            <option value="Public Limited Companies (PLC)" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Public Limited Companies (PLC)</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">BR Number</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                            <BadgeCheck size={18} />
                                        </span>
                                        <input
                                            name="bizRegNo"
                                            type="text"
                                            required
                                            value={formData.bizRegNo}
                                            onChange={handleChange}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                            placeholder="Registration Number"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supplied Material Category</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                            <BadgeCheck size={18} />
                                        </span>
                                        <select
                                            name="supplier_product_type"
                                            value={formData.supplier_product_type}
                                            onChange={handleChange}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm"
                                        >
                                            <option value="Metals & Metallurgy" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Metals & Metallurgy</option>
                                            <option value="Polymers & Plastics" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Polymers & Plastics</option>
                                            <option value="Ceramics & Construction Aggregates" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Ceramics & Construction Aggregates</option>
                                            <option value="Composite Materials" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Composite Materials</option>
                                            <option value="Natural Resources & Organic Materials" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Natural Resources & Organic Materials</option>
                                            <option value="Electrical, Electronic & Mechanical Assemblies" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Electrical, Electronic & Mechanical Assemblies</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Supply Role</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                            <User size={18} />
                                        </span>
                                        <select
                                            name="supply_role"
                                            value={formData.supply_role}
                                            onChange={handleChange}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm"
                                        >
                                            <option value="Agents" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Agents</option>
                                            <option value="Distributors" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Distributors</option>
                                            <option value="Importers" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Importers</option>
                                            <option value="Sole Agent" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Sole Agent</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Person</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                            <User size={18} />
                                        </span>
                                        <input
                                            name="contactPerson"
                                            type="text"
                                            required
                                            value={formData.contactPerson}
                                            onChange={handleChange}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                            placeholder="Contact Person Name"
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Password fields */}
                        <div className="mt-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <Lock size={18} />
                                </span>
                                <input
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-12 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder="••••••••"
                                />
                                <div
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer text-gray-400 hover:text-purple-500"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </div>
                            </div>
                        </div>

                        <div className="mt-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm Password</label>
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                                    <Lock size={18} />
                                </span>
                                <input
                                    name="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    required
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className="block w-full pl-10 pr-12 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                                    placeholder="••••••••"
                                />
                                <div
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer text-gray-400 hover:text-purple-500"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="md:col-span-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg text-sm border border-red-200 dark:border-red-800">
                                {error}
                            </div>
                        )}

                        <div className="md:col-span-2 mt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className={`w-full flex items-center justify-center py-3.5 px-4 rounded-xl text-white font-bold text-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg hover:shadow-purple-500/20 disabled:opacity-50 disabled:scale-100`}
                            >
                                {loading ? 'Creating Account...' : 'Create Account'}
                                {!loading && <ArrowRight className="ml-2 h-5 w-5" />}
                            </button>
                        </div>
                    </form>

                    <div className="mt-8 text-center">
                        <p className="text-gray-600 dark:text-gray-400">
                            Already have an account?{' '}
                            <Link to="/login" className="text-purple-600 dark:text-purple-400 font-bold hover:underline">
                                Sign In
                            </Link>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

